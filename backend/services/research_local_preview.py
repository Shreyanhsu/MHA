# backend/services/research_local_preview.py

"""
LOCAL DEVELOPMENT PREVIEW — serve the validated research release from a local file.

Purpose
-------
Let the ``/admin/research`` dashboard be inspected on localhost against the real,
already-validated research payload, without publishing anything to Supabase.

Safety rules enforced by this module
------------------------------------
1. Off unless explicitly enabled: preview activates only when
   ``RESEARCH_LOCAL_PREVIEW`` is an explicit truthy value AND
   ``RESEARCH_LOCAL_PREVIEW_DIR`` points at the release directory.
2. Production refusal: :func:`assert_preview_allowed` raises ``RuntimeError`` when
   the application looks like production (``ENVIRONMENT``/``APP_ENV`` set to
   production/prod, or a Render runtime is detected). The refusal is also invoked
   at ``main`` import time, so a deployed service cannot boot with preview on.
3. No database access: preview never constructs a Supabase client and never writes
   to ``research_releases``. Its only source is the JSON file on disk.
4. No fabricated data: the payload is read from disk verbatim, its canonical
   SHA-256 is recomputed with ``research_service.compute_payload_sha256`` and must
   equal the manifest's ``payload_sha256``, and it is then validated with the real
   ``ResearchRelease`` model. Any mismatch aborts the preview.
5. Authentication unchanged: the router still requires ``require_admin``.

Publication status
------------------
Preview mode produces NO database row and writes nothing. The
``publication_status`` value stored on the record returned here is a code-level
gate input required by the existing ``ResearchService`` (which only serves
recorded-as-published rows); it is NOT a database publication status. The truthful
user-visible state is reported by :func:`build_preview_status` as
``database_publication_status = "not_published"`` and is labelled in the UI as
"LOCAL PREVIEW — NOT PUBLISHED".
"""

from __future__ import annotations

import json
import logging
import os
from pathlib import Path
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, ConfigDict, ValidationError

from schemas.research import ResearchRelease
from services.research_service import (
    APPROVED_PUBLICATION_STATUS,
    ResearchPayloadInvalid,
    ResearchStorageUnavailable,
    compute_payload_sha256,
)

logger = logging.getLogger(__name__)

# Explicit local-development configuration flags.
PREVIEW_ENABLE_VAR = "RESEARCH_LOCAL_PREVIEW"
PREVIEW_DIR_VAR = "RESEARCH_LOCAL_PREVIEW_DIR"

MANIFEST_NAME = "release_manifest.json"
DEFAULT_RELEASE_FILE = "research_release_v1.json"

# Banner text the frontend renders verbatim.
PREVIEW_NOTICE = "LOCAL PREVIEW — NOT PUBLISHED"

_TRUTHY = frozenset({"1", "true", "yes", "on"})
_PRODUCTION_ENVIRONMENTS = frozenset({"production", "prod"})


# -------------------------------------------------
# CONFIGURATION / GUARDS
# -------------------------------------------------
def _truthy(raw: Optional[str]) -> bool:
    return (raw or "").strip().lower() in _TRUTHY


def is_production_environment() -> bool:
    """True when the process looks like a deployed production service."""
    for var in ("ENVIRONMENT", "APP_ENV"):
        if (os.getenv(var) or "").strip().lower() in _PRODUCTION_ENVIRONMENTS:
            return True
    # Render sets these on every deployed service.
    return bool(os.getenv("RENDER") or os.getenv("RENDER_SERVICE_ID"))


def preview_enabled() -> bool:
    """True only when the local preview flag is explicitly switched on."""
    return _truthy(os.getenv(PREVIEW_ENABLE_VAR))


def preview_dir() -> Optional[Path]:
    """Configured release directory, or None when unset."""
    raw = (os.getenv(PREVIEW_DIR_VAR) or "").strip()
    if not raw:
        return None
    return Path(raw).expanduser()


def assert_preview_allowed() -> None:
    """
    Hard gate. Raises ``RuntimeError`` rather than silently falling back.

    Called at ``main`` import time and again before every preview read, so an
    accidental production configuration fails loudly instead of serving a local
    file as if it were a published release.
    """
    if not preview_enabled():
        return

    if is_production_environment():
        raise RuntimeError(
            f"{PREVIEW_ENABLE_VAR} is enabled but this application is configured for "
            "production. The local research preview must never run in a deployed "
            "environment; unset it to start normally."
        )

    if preview_dir() is None:
        raise RuntimeError(
            f"{PREVIEW_ENABLE_VAR} is enabled but {PREVIEW_DIR_VAR} is not set. "
            "Point it at the directory containing the release JSON and "
            f"{MANIFEST_NAME}."
        )


# -------------------------------------------------
# PREVIEW STATUS MODEL (metadata only — never research data)
# -------------------------------------------------
class ResearchPreviewStatus(BaseModel):
    """
    Non-payload metadata describing where research results come from.

    Deliberately contains no research values: only provenance/configuration so the
    UI can distinguish a local preview from a database-published release.
    """

    model_config = ConfigDict(extra="forbid")

    local_preview: bool
    notice: Optional[str] = None
    source: str
    release_dir: Optional[str] = None
    release_file: Optional[str] = None
    release_id: Optional[str] = None
    payload_sha256: Optional[str] = None
    hash_verified: Optional[bool] = None
    payload_validated: Optional[bool] = None
    database_write_performed: bool = False
    database_publication_status: Optional[str] = None
    message: Optional[str] = None


# -------------------------------------------------
# LOCAL FILE REPOSITORY
# -------------------------------------------------
class LocalFileResearchReleaseRepository:
    """
    Read-only repository serving one release from a local directory.

    Returns the same record shape as ``SupabaseResearchReleaseRepository`` so the
    existing ``ResearchService`` gates (payload hash verification, ``ResearchRelease``
    model validation, DB/payload status consistency) apply completely unchanged.

    The file is re-read on every call: nothing is cached, so regenerating the
    release on disk is picked up without a restart.
    """

    def __init__(self, release_dir: Path) -> None:
        self._dir = Path(release_dir)
        self.release_path: Optional[Path] = None

    # -- file access -----------------------------------------------------
    @staticmethod
    def _read_json_object(path: Path, label: str) -> Dict[str, Any]:
        try:
            raw = path.read_text(encoding="utf-8")
        except OSError as exc:
            raise ResearchStorageUnavailable(
                f"local preview {label} could not be read"
            ) from exc
        try:
            data = json.loads(raw)
        except json.JSONDecodeError as exc:
            raise ResearchPayloadInvalid(
                f"local preview {label} is not valid JSON"
            ) from exc
        if not isinstance(data, dict):
            raise ResearchPayloadInvalid(
                f"local preview {label} is not a JSON object"
            )
        return data

    def _resolve_files(self) -> tuple[Dict[str, Any], Path]:
        manifest_path = self._dir / MANIFEST_NAME
        if not manifest_path.is_file():
            raise ResearchStorageUnavailable(f"local preview manifest not found at {MANIFEST_NAME}")
        manifest = self._read_json_object(manifest_path, "manifest")

        release_name = manifest.get("release_file") or DEFAULT_RELEASE_FILE
        release_path = self._dir / str(release_name)
        if not release_path.is_file():
            candidates = sorted(self._dir.glob("research_release*.json"))
            if not candidates:
                raise ResearchStorageUnavailable(
                    "local preview release JSON was not found in the configured directory"
                )
            release_path = candidates[0]

        return manifest, release_path

    # -- record construction --------------------------------------------
    def load(self) -> Dict[str, Any]:
        """
        Build the release record from disk, verifying hash then contract.

        Raises ``ResearchPayloadInvalid`` / ``ResearchStorageUnavailable``; the
        router maps those to 502/503 without leaking file paths or exception text.
        """
        assert_preview_allowed()

        manifest, release_path = self._resolve_files()
        self.release_path = release_path

        payload = self._read_json_object(release_path, "release payload")

        expected = manifest.get("payload_sha256")
        if not isinstance(expected, str) or not expected.strip():
            raise ResearchPayloadInvalid("local preview manifest has no payload_sha256")
        actual = compute_payload_sha256(payload)
        if actual != expected.strip().lower():
            logger.warning("local preview payload hash does not match the manifest")
            raise ResearchPayloadInvalid(
                "local preview payload hash does not match the manifest"
            )

        try:
            release = ResearchRelease.model_validate(payload)
        except ValidationError as exc:
            logger.warning(
                "local preview payload failed contract validation: %s",
                [(error.get("loc"), error.get("type", "unknown")) for error in exc.errors()],
            )
            raise ResearchPayloadInvalid(
                "local preview payload failed contract validation"
            ) from exc

        return {
            # `publication_status` below is a code-level gate input for the existing
            # ResearchService, NOT a database publication status: preview mode writes
            # nothing. See this module's docstring.
            "release_id": release.release.release_id,
            "publication_status": APPROVED_PUBLICATION_STATUS,
            "validation_status": release.release.validation_status.value,
            "is_active": True,
            "published_at": release.release.published_at.isoformat(),
            "payload_sha256": actual,
            "payload": payload,
        }

    # -- ResearchReleaseRepository interface -----------------------------
    def get_active_release(self) -> Optional[Dict[str, Any]]:
        return self.load()

    def get_release(self, release_id: str) -> Optional[Dict[str, Any]]:
        record = self.load()
        return record if record["release_id"] == release_id else None

    def list_releases(self) -> List[Dict[str, Any]]:
        return [self.load()]


# -------------------------------------------------
# STATUS REPORT
# -------------------------------------------------
def build_preview_status() -> ResearchPreviewStatus:
    """Report the actual research-result source. Never includes research values."""
    if not preview_enabled():
        return ResearchPreviewStatus(
            local_preview=False,
            source="database",
            database_write_performed=False,
            database_publication_status="managed_by_database",
            message="Research results are served from the published database release.",
        )

    directory = preview_dir()
    status = ResearchPreviewStatus(
        local_preview=True,
        notice=PREVIEW_NOTICE,
        source="local_file",
        release_dir=str(directory) if directory else None,
        database_write_performed=False,
        database_publication_status="not_published",
    )

    if directory is None:
        status.message = f"{PREVIEW_DIR_VAR} is not configured"
        return status

    repository = LocalFileResearchReleaseRepository(directory)
    try:
        record = repository.load()
    except (ResearchPayloadInvalid, ResearchStorageUnavailable) as exc:
        # Local configuration/provenance diagnostics only — no secrets, no payload.
        status.message = str(exc)
        return status

    status.release_id = record["release_id"]
    status.payload_sha256 = record["payload_sha256"]
    status.hash_verified = True
    status.payload_validated = True
    if repository.release_path is not None:
        status.release_file = repository.release_path.name
    status.message = PREVIEW_NOTICE
    return status


def log_preview_startup() -> None:
    """Best-effort startup line so local runs are unambiguous in the logs."""
    if not preview_enabled():
        return
    message = (
        f"RESEARCH LOCAL PREVIEW ENABLED (dir={preview_dir()}) — serving an "
        "unpublished local release; no database reads or writes occur."
    )
    logger.info(message)
    try:
        print(f"LOCAL_PREVIEW_STARTUP: {message}", flush=True)
    except Exception:
        pass
