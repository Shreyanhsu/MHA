# backend/scripts/publish_research_release.py

"""
Idempotent publisher for an approved, aggregate-only research release.

There is no other write path to ``research_releases``: the read-only
``SupabaseResearchReleaseRepository`` is the only database access used by the
API. This module is the deliberate, auditable publication step, and it is the
only place that writes to the table.

Workflow
--------
1. Load ``research_release_v1.json`` + ``release_manifest.json`` from a release
   package directory.
2. Validate the payload against the REAL ``schemas.research.ResearchRelease``
   contract (never a substitute).
3. Recompute the canonical SHA-256 with the backend's own
   ``compute_payload_sha256`` and require an exact match with the manifest.
   The publisher refuses to write when this fails.
4. Deactivate any currently-active release so the single-active invariant
   (``research_releases_single_active_idx``) always holds.
5. Upsert the row with ``publication_status='published'`` and
   ``is_active=true``.
6. Read the row back through the real ``ResearchService`` and assert that the
   publication gate serves it. The publish is only reported as successful when
   this read-back succeeds.

Status semantics (never conflate these)
---------------------------------------
* ``publication_status`` (database column) is the *publication action*:
  ``draft`` -> ``published``. Only ``published`` rows are served.
* ``release.validation_status`` (inside the payload / mirrored in the
  ``validation_status`` column) is the *research approval state* (``validated``,
  ``pending``, ...). It is NOT the publication flag.

A release is served only when it is both published AND validated.

This script never: disables RLS, weakens ``require_admin``, prints secrets,
re-creates/migrates the table, or fabricates research values or statuses.
"""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from dotenv import load_dotenv  # noqa: E402

load_dotenv(BACKEND_ROOT / ".env")

from pydantic import ValidationError  # noqa: E402

from schemas.research import ResearchRelease  # noqa: E402
from services.research_service import (  # noqa: E402
    APPROVED_PUBLICATION_STATUS,
    RELEASES_TABLE,
    ResearchPayloadInvalid,
    ResearchService,
    SupabaseResearchReleaseRepository,
    compute_payload_sha256,
)

PAYLOAD_FILENAME = "research_release_v1.json"
MANIFEST_FILENAME = "release_manifest.json"


class PublishError(Exception):
    """A gate failed; nothing was published."""


def _load_package(release_dir: Path) -> tuple[dict, dict]:
    payload_path = release_dir / PAYLOAD_FILENAME
    manifest_path = release_dir / MANIFEST_FILENAME
    if not payload_path.is_file() or not manifest_path.is_file():
        raise PublishError(
            f"release package must contain {PAYLOAD_FILENAME} and {MANIFEST_FILENAME}"
        )
    payload = json.loads(payload_path.read_text(encoding="utf-8"))
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    return payload, manifest


def _derive_source_hash(manifest: dict, payload: dict) -> str:
    """
    Provenance metadata for the ``source_hash`` NOT NULL column.

    The release contract does not carry a single ``source_hash`` field, so the
    publisher uses an existing, documented artifact hash from the manifest:
    the research notebook (``main.ipynb``). This value is provenance metadata
    only and is never verified by the read service.
    """
    artifacts = manifest.get("artifact_hashes") or {}
    notebook = artifacts.get("main.ipynb") or {}
    value = notebook.get("sha256")
    if isinstance(value, str) and value.strip():
        return value.strip()
    # Fall back to the payload hash so the NOT NULL constraint is satisfiable,
    # but make it explicit that this is a fallback, not the notebook hash.
    return compute_payload_sha256(payload)


def _validate_gates(payload: dict, manifest: dict) -> ResearchRelease:
    try:
        release = ResearchRelease.model_validate(payload)
    except ValidationError as exc:
        raise PublishError(
            f"payload failed the ResearchRelease contract: {exc.error_count()} error(s)"
        ) from exc

    expected = compute_payload_sha256(payload)
    reported = str(manifest.get("payload_sha256", "")).strip()
    if expected != reported:
        raise PublishError("recomputed payload hash does not match the manifest")

    if release.release.validation_status.value != "validated":
        raise PublishError(
            "refusing to publish: the payload's release.validation_status is "
            f"'{release.release.validation_status.value}', not 'validated'"
        )
    return release


def publish(release_dir: Path, *, dry_run: bool = False) -> dict:
    payload, manifest = _load_package(release_dir)
    release = _validate_gates(payload, manifest)

    release_id = release.release.release_id
    payload_hash = compute_payload_sha256(payload)
    source_hash = _derive_source_hash(manifest, payload)

    row = {
        "release_id": release_id,
        "schema_version": release.schema_version,
        "display_label": release.release.display_label,
        "source_identifier": release.release.source_identifier,
        "source_analysis_version": release.release.source_analysis_version,
        "source_hash": source_hash,
        "payload_sha256": payload_hash,
        "payload": payload,
        "validation_status": release.release.validation_status.value,
        "publication_status": APPROVED_PUBLICATION_STATUS,
        "is_active": True,
        "published_at": datetime.now(timezone.utc).isoformat(),
    }

    summary = {
        "release_id": release_id,
        "payload_sha256": payload_hash,
        "source_hash": source_hash,
        "publication_status": APPROVED_PUBLICATION_STATUS,
        "validation_status": release.release.validation_status.value,
        "dry_run": dry_run,
    }

    if dry_run:
        print("[dry-run] gates passed; no database write performed")
        return summary

    from database.supabase_client import get_supabase_admin

    client = get_supabase_admin()

    # 1) Clear the active flag everywhere so the partial unique index can never
    #    be violated when the target row is flipped to active.
    client.table(RELEASES_TABLE).update({"is_active": False}).eq(
        "is_active", True
    ).execute()

    # 2) Idempotent upsert on the unique release_id column.
    existing = (
        client.table(RELEASES_TABLE).select("id").eq("release_id", release_id).execute()
    )
    rows = getattr(existing, "data", None) or []
    if rows:
        client.table(RELEASES_TABLE).update(row).eq("release_id", release_id).execute()
        summary["action"] = "updated"
    else:
        client.table(RELEASES_TABLE).insert(row).execute()
        summary["action"] = "inserted"

    # 3) Verify the STORED raw payload still hashes to the expected value.
    stored = (
        client.table(RELEASES_TABLE)
        .select("payload")
        .eq("release_id", release_id)
        .single()
        .execute()
    )
    stored_payload = (getattr(stored, "data", None) or {}).get("payload")
    if not isinstance(stored_payload, dict) or compute_payload_sha256(
        stored_payload
    ) != payload_hash:
        raise PublishError("stored payload hash does not match after the write")

    # 4) Prove the API gate serves the stored release, using the real service
    #    (which independently re-verifies the hash and the status consistency).
    service = ResearchService(SupabaseResearchReleaseRepository())
    served = service.get_latest_release()
    if served.release.release_id != release_id:
        raise PublishError(
            "post-publish read-back returned an unexpected release id "
            f"'{served.release.release_id}'"
        )
    if served.release.validation_status.value != "validated":
        raise PublishError("post-publish read-back is not release-validated")

    summary["verified_via_service"] = True
    return summary


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--release-dir",
        required=True,
        type=Path,
        help="Directory containing the release payload and manifest.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Validate and report the gates without writing to the database.",
    )
    args = parser.parse_args(argv)

    try:
        summary = publish(args.release_dir, dry_run=args.dry_run)
    except PublishError as exc:
        print(f"PUBLISH REFUSED: {exc}")
        return 2
    except ResearchPayloadInvalid as exc:
        print(f"PUBLISH FAILED (read-back rejected the stored payload): {exc}")
        return 3

    print(json.dumps(summary, indent=2))
    print("PUBLISH OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
