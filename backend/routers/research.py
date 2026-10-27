# backend/routers/research.py

"""
Administrator-only endpoints for approved, versioned research results.

Separate from the operational analytics router: every route here requires the
existing ``require_admin`` dependency and the research data is aggregate-only.

Routes (no conflict with existing /admin/* paths):
  GET /admin/research/latest
  GET /admin/research/versions
  GET /admin/research/versions/{release_id}
  GET /admin/research/preview

``/preview`` reports only provenance (local file vs database) so the UI can label a
local development preview distinctly from a published release. It never returns
research values.
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Path, status

from core.admin_dependencies import require_admin
from schemas.research import ResearchRelease, ResearchReleaseSummary
from services import research_local_preview
from services.research_service import (
    ResearchError,
    ResearchPayloadInvalid,
    ResearchReleaseNotApproved,
    ResearchReleaseNotFound,
    ResearchReleaseRepository,
    ResearchService,
    ResearchStorageUnavailable,
    SupabaseResearchReleaseRepository,
)

router = APIRouter(prefix="/admin/research", tags=["Admin Research"])

# Fixed, generic messages — they must never echo internal exceptions or config.
NO_RELEASE_DETAIL = "No approved research release is available"
RELEASE_NOT_FOUND_DETAIL = "Research release not found"
INVALID_PAYLOAD_DETAIL = "Research release payload failed validation"
STORAGE_DETAIL = "Research results are currently unavailable"
INTERNAL_DETAIL = "An internal error occurred while producing research results"


def get_research_repository() -> ResearchReleaseRepository:
    """
    Overridable repository dependency.

    Production: Supabase-backed repository (no I/O at construction time).
    Local development: file-backed preview repository, chosen only when
        ``RESEARCH_LOCAL_PREVIEW`` is explicitly enabled — it reads the release
        JSON from disk and performs no database access at all.
    Tests: replaced via ``app.dependency_overrides`` so no database is touched.
    """
    if research_local_preview.preview_enabled():
        research_local_preview.assert_preview_allowed()
        directory = research_local_preview.preview_dir()
        if directory is None:  # assert_preview_allowed already guarantees this
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=STORAGE_DETAIL
            )
        return research_local_preview.LocalFileResearchReleaseRepository(directory)
    return SupabaseResearchReleaseRepository()


def get_research_service(
    repository: ResearchReleaseRepository = Depends(get_research_repository),
) -> ResearchService:
    return ResearchService(repository)


@router.get("/preview", response_model=research_local_preview.ResearchPreviewStatus)
def get_research_preview_status(
    user: dict = Depends(require_admin),
) -> research_local_preview.ResearchPreviewStatus:
    """
    Report where research results come from (local file vs published database).

    Provenance only — no research values. Used by the UI to show the
    "LOCAL PREVIEW — NOT PUBLISHED" banner so a local preview can never be
    mistaken for a live published release.
    """
    return research_local_preview.build_preview_status()


def _raise_http_for_service_error(exc: ResearchError, not_found_detail: str) -> None:
    """Translate a domain error into a safe HTTP response. Always raises."""
    if isinstance(exc, (ResearchReleaseNotFound, ResearchReleaseNotApproved)):
        # Unpublished releases are reported as not-found so their existence is
        # not disclosed.
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=not_found_detail
        ) from exc
    if isinstance(exc, ResearchPayloadInvalid):
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY, detail=INVALID_PAYLOAD_DETAIL
        ) from exc
    if isinstance(exc, ResearchStorageUnavailable):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=STORAGE_DETAIL
        ) from exc
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=INTERNAL_DETAIL
    ) from exc


@router.get("/latest", response_model=ResearchRelease)
def get_latest_research_release(
    user: dict = Depends(require_admin),
    service: ResearchService = Depends(get_research_service),
) -> ResearchRelease:
    """Return the current approved research release. 404 if none is published."""
    try:
        return service.get_latest_release()
    except ResearchError as exc:
        _raise_http_for_service_error(exc, NO_RELEASE_DETAIL)


@router.get("/versions", response_model=List[ResearchReleaseSummary])
def list_research_release_versions(
    user: dict = Depends(require_admin),
    service: ResearchService = Depends(get_research_service),
) -> List[ResearchReleaseSummary]:
    """List approved research release versions (metadata only, newest first)."""
    try:
        return service.list_releases()
    except ResearchError as exc:
        _raise_http_for_service_error(exc, NO_RELEASE_DETAIL)


@router.get("/versions/{release_id}", response_model=ResearchRelease)
def get_research_release_version(
    release_id: str = Path(..., min_length=1, max_length=128),
    user: dict = Depends(require_admin),
    service: ResearchService = Depends(get_research_service),
) -> ResearchRelease:
    """Return one approved research release by id. 404 if missing or unpublished."""
    try:
        return service.get_release(release_id)
    except ResearchError as exc:
        _raise_http_for_service_error(exc, RELEASE_NOT_FOUND_DETAIL)
