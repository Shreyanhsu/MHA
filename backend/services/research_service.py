# backend/services/research_service.py

"""
Research-results delivery service.

Retrieves approved, versioned, aggregate-only research releases and validates them
against ``schemas.research``. It deliberately does NOT:

- connect to Supabase unless a repository method is actually invoked,
- train models or recompute any statistical result,
- serve unpublished, invalid or mismatched releases,
- return participant/student-level data.

A release is served only when it is BOTH published and overall-validated, and
only when the database row agrees with its payload:
- the database ``validation_status`` column must equal the payload's
  ``release.validation_status`` (release-level only; chart-level statuses stay
  independent), and
- ``payload_sha256`` must equal the canonical hash of the stored payload
  (:func:`compute_payload_sha256`), otherwise the release is rejected.

The repository is injected so the service can be exercised fully offline. The
default Supabase-backed repository is only instantiated when the router's own
dependency is used (never in tests).
"""

from __future__ import annotations

import hashlib
import hmac
import json
import logging
from datetime import timezone
from typing import Any, Dict, List, Optional, Protocol, Tuple, runtime_checkable

from pydantic import ValidationError

from schemas.research import (
    ResearchRelease,
    ResearchReleaseSummary,
    ResearchValidationStatus,
)

logger = logging.getLogger(__name__)

# Table holding versioned, aggregate-only research results (design only in Phase 3A).
RELEASES_TABLE = "research_releases"

# Only rows with this publication status are considered approved.
APPROVED_PUBLICATION_STATUS = "published"

# A published release must additionally carry an overall 'validated' status.
APPROVED_VALIDATION_STATUS = ResearchValidationStatus.validated.value

# Columns required to build a release response. ``validation_status`` is the
# database-level release status and must agree with the payload's
# ``release.validation_status`` (see ``_assert_status_consistency``).
RELEASE_COLUMNS = (
    "release_id",
    "publication_status",
    "validation_status",
    "is_active",
    "published_at",
    "payload_sha256",
    "payload",
)

# Canonical serialization used to hash a stored payload. A publisher must hash
# exactly these bytes (UTF-8, keys sorted, compact separators, no ASCII escaping,
# NaN/infinity rejected). NOTE: this is only verified when a compatible publisher
# writes matching values; see ``_verify_payload_hash``.
PAYLOAD_HASH_ALGORITHM = "sha256"


def canonical_payload_bytes(payload: Dict[str, Any]) -> bytes:
    """Deterministic UTF-8 encoding of an aggregate payload dictionary."""
    return json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
        allow_nan=False,
    ).encode("utf-8")


def compute_payload_sha256(payload: Dict[str, Any]) -> str:
    """Lowercase hex SHA-256 of :func:`canonical_payload_bytes`."""
    return hashlib.sha256(canonical_payload_bytes(payload)).hexdigest()


# -------------------------------------------------
# DOMAIN ERRORS
# -------------------------------------------------
class ResearchError(Exception):
    """Base class for research-results delivery errors."""


class ResearchReleaseNotFound(ResearchError):
    """No approved release matches the request."""


class ResearchReleaseNotApproved(ResearchError):
    """The release exists but is not published/approved."""


class ResearchPayloadInvalid(ResearchError):
    """The stored payload failed contract validation."""


class ResearchStorageUnavailable(ResearchError):
    """The underlying release repository could not be reached."""


# -------------------------------------------------
# REPOSITORY INTERFACE
# -------------------------------------------------
@runtime_checkable
class ResearchReleaseRepository(Protocol):
    """Read-only access to stored research releases."""

    def get_active_release(self) -> Optional[Dict[str, Any]]:
        """Return the current published release row, or None."""
        ...

    def get_release(self, release_id: str) -> Optional[Dict[str, Any]]:
        """Return a single release row regardless of publication status, or None."""
        ...

    def list_releases(self) -> List[Dict[str, Any]]:
        """Return all release rows (any status)."""
        ...


class SupabaseResearchReleaseRepository:
    """
    Repository backed by the future ``research_releases`` table.

    The client factory is resolved lazily on first use, so constructing this
    object performs no I/O and no network call.
    """

    def __init__(self, client_factory=None) -> None:
        if client_factory is None:
            from database.supabase_client import get_supabase_admin  # lazy import

            client_factory = get_supabase_admin
        self._client_factory = client_factory

    # -- internal helpers ------------------------------------------------
    def _client(self):
        return self._client_factory()

    @staticmethod
    def _safe_failure(exc: Exception) -> str:
        # Never surface exception text (it can contain URLs/keys) to callers.
        return f"research release lookup failed ({type(exc).__name__})"

    def _run(self, build_query):
        """
        Build and execute a query inside one guarded block, so client creation,
        query construction and transport failures all surface as a single
        sanitised storage error.
        """
        try:
            return build_query(self._client()).execute()
        except Exception as exc:  # storage/transport failure
            logger.warning("research release lookup failed: %s", type(exc).__name__)
            raise ResearchStorageUnavailable(self._safe_failure(exc)) from exc

    # -- interface -------------------------------------------------------
    def get_active_release(self) -> Optional[Dict[str, Any]]:
        response = self._run(
            lambda client: client.table(RELEASES_TABLE)
            .select(",".join(RELEASE_COLUMNS))
            .eq("publication_status", APPROVED_PUBLICATION_STATUS)
            .eq("is_active", True)
            .order("published_at", desc=True)
            .limit(1)
        )
        rows = getattr(response, "data", None) or []
        return rows[0] if rows else None

    def get_release(self, release_id: str) -> Optional[Dict[str, Any]]:
        response = self._run(
            lambda client: client.table(RELEASES_TABLE)
            .select(",".join(RELEASE_COLUMNS))
            .eq("release_id", release_id)
            .limit(1)
        )
        rows = getattr(response, "data", None) or []
        return rows[0] if rows else None

    def list_releases(self) -> List[Dict[str, Any]]:
        response = self._run(
            lambda client: client.table(RELEASES_TABLE)
            .select(",".join(RELEASE_COLUMNS))
            .eq("publication_status", APPROVED_PUBLICATION_STATUS)
            .order("published_at", desc=True)
        )
        return list(getattr(response, "data", None) or [])


# -------------------------------------------------
# SERVICE
# -------------------------------------------------
class ResearchService:
    """Validated, approved-only access to research releases."""

    def __init__(self, repository: ResearchReleaseRepository) -> None:
        self._repository = repository

    # -- public API ------------------------------------------------------
    def get_latest_release(self) -> ResearchRelease:
        record = self._repository.get_active_release()
        if not record:
            raise ResearchReleaseNotFound("no approved research release is available")
        if not self._is_published(record):
            raise ResearchReleaseNotApproved("research release is not published")
        release = self._build_release(record)
        if release.release.validation_status.value != APPROVED_VALIDATION_STATUS:
            # Published but not overall-validated: must not be served as approved.
            raise ResearchReleaseNotApproved("research release is not validated")
        return release

    def get_release(self, release_id: str) -> ResearchRelease:
        if not isinstance(release_id, str) or not release_id.strip():
            raise ResearchReleaseNotFound("research release not found")

        requested = release_id.strip()
        record = self._repository.get_release(requested)
        if not record:
            raise ResearchReleaseNotFound("research release not found")
        if not self._is_published(record):
            raise ResearchReleaseNotApproved("research release is not published")

        release = self._build_release(record)
        if release.release.release_id != requested:
            # Guard against serving a payload that does not match the requested id.
            logger.warning(
                "research release id mismatch for '%s' (payload id differs)", requested
            )
            raise ResearchPayloadInvalid("release payload does not match the requested id")
        if release.release.validation_status.value != APPROVED_VALIDATION_STATUS:
            raise ResearchReleaseNotApproved("research release is not validated")
        return release

    def list_releases(self) -> List[ResearchReleaseSummary]:
        records = self._repository.list_releases() or []
        summaries: List[ResearchReleaseSummary] = []
        for record in records:
            if not self._is_published(record):
                continue
            try:
                release = self._build_release(record)
            except ResearchPayloadInvalid:
                logger.warning(
                    "skipping research release with invalid payload: %s",
                    record.get("release_id"),
                )
                continue
            if release.release.validation_status.value != APPROVED_VALIDATION_STATUS:
                # Publicly inconsistent or unvalidated release: never listed.
                continue
            summaries.append(self._build_summary(release, record))

        summaries.sort(key=self._sort_key, reverse=True)
        return summaries

    # -- helpers ---------------------------------------------------------
    @staticmethod
    def _is_published(record: Dict[str, Any]) -> bool:
        status = str(record.get("publication_status", "")).strip().lower()
        return status == APPROVED_PUBLICATION_STATUS

    @staticmethod
    def _sort_key(summary: ResearchReleaseSummary):
        published_at = summary.published_at
        if published_at.tzinfo is None:
            published_at = published_at.replace(tzinfo=timezone.utc)
        return published_at

    def _build_release(self, record: Dict[str, Any]) -> ResearchRelease:
        payload = record.get("payload")
        if not isinstance(payload, dict):
            raise ResearchPayloadInvalid("release payload is missing or not an object")

        self._verify_payload_hash(record, payload)

        try:
            release = ResearchRelease.model_validate(payload)
        except ValidationError as exc:
            logger.warning(
                "research release payload failed validation: %s",
                self._summarize_validation_error(exc),
            )
            raise ResearchPayloadInvalid("release payload failed validation") from exc

        self._assert_status_consistency(record, release)
        return release

    def _verify_payload_hash(
        self, record: Dict[str, Any], payload: Dict[str, Any]
    ) -> None:
        """Recompute the canonical hash and compare it to the stored value."""
        stored = record.get("payload_sha256")
        if not isinstance(stored, str) or not stored.strip():
            raise ResearchPayloadInvalid("stored payload hash is missing")

        expected = compute_payload_sha256(payload)
        if not hmac.compare_digest(stored.strip().lower(), expected):
            logger.warning(
                "research release payload hash mismatch for '%s'",
                record.get("release_id"),
            )
            raise ResearchPayloadInvalid("stored payload hash does not match payload")

    def _assert_status_consistency(
        self, record: Dict[str, Any], release: ResearchRelease
    ) -> None:
        """
        Require the database release status to agree with the payload.

        The database ``validation_status`` column and the payload's
        ``release.validation_status`` are both release-level and must match.
        Chart-level statuses are deliberately NOT compared here, so a validated
        release may still legitimately contain individual pending charts.
        """
        column_status = str(record.get("validation_status", "")).strip().lower()
        payload_status = release.release.validation_status.value
        if column_status != payload_status:
            logger.warning(
                "research release validation status mismatch for '%s' "
                "(database=%r payload=%r)",
                record.get("release_id"),
                column_status,
                payload_status,
            )
            raise ResearchPayloadInvalid(
                "database validation status does not match the payload"
            )

        column_release_id = str(record.get("release_id", "")).strip()
        payload_release_id = release.release.release_id
        if column_release_id and column_release_id != payload_release_id:
            logger.warning(
                "research release id mismatch for '%s' (payload id %r)",
                column_release_id,
                payload_release_id,
            )
            raise ResearchPayloadInvalid(
                "database release id does not match the payload"
            )

    @staticmethod
    def _summarize_validation_error(exc: ValidationError) -> List[Tuple[Any, str]]:
        # Log locations/types only — never the offending values.
        return [(error.get("loc"), error.get("type", "unknown")) for error in exc.errors()]

    @staticmethod
    def _build_summary(
        release: ResearchRelease, record: Dict[str, Any]
    ) -> ResearchReleaseSummary:
        return ResearchReleaseSummary(
            release_id=release.release.release_id,
            display_label=release.release.display_label,
            published_at=release.release.published_at,
            schema_version=release.schema_version,
            source_identifier=release.release.source_identifier,
            source_analysis_version=release.release.source_analysis_version,
            validation_status=release.release.validation_status,
            is_active=bool(record.get("is_active")),
        )
