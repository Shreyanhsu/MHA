# backend/routers/assessments.py

from fastapi import APIRouter, Depends, status, HTTPException

from core.auth_dependencies import require_auth
from services.assessment_service import AssessmentService
from schemas.assessment import (
    QuestionResponse,
    StartAssessmentResponse,
    SubmitAssessmentRequest,
    SubmitAssessmentResponse,
)

# ✅ MUST be at top-level (not indented)
router = APIRouter(prefix="/assessments", tags=["Assessments"])


# -------------------------------------------------
# GET QUESTIONS
# -------------------------------------------------
@router.get("/questions", response_model=list[QuestionResponse])
def get_questions(user=Depends(require_auth)):
    return AssessmentService.get_active_questions()


# -------------------------------------------------
# START ASSESSMENT
# -------------------------------------------------
@router.post(
    "/start",
    response_model=StartAssessmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def start_assessment(user=Depends(require_auth)):
    try:
        return AssessmentService.start_assessment(user["id"])
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

# -------------------------------------------------
# GET ACTIVE ASSESSMENT
# -------------------------------------------------
@router.get("/active")
def get_active_assessment(user=Depends(require_auth)):
    """
    Returns the currently active assessment for the authenticated user.
    """
    active = AssessmentService.get_active_assessment(user["id"])

    if not active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active assessment found",
        )

    return active


# -------------------------------------------------
# SUBMIT ASSESSMENT
# -------------------------------------------------
@router.post(
    "/{assessment_id}/submit",
    response_model=SubmitAssessmentResponse,
)
def submit_assessment(
    assessment_id: str,
    payload: SubmitAssessmentRequest,
    user=Depends(require_auth),
):
    try:
        return AssessmentService.submit_assessment(
            user_id=user["id"],
            assessment_id=assessment_id,
            answers=[a.dict() for a in payload.answers],
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


# -------------------------------------------------
# GET ASSESSMENT RESULTS
# -------------------------------------------------
@router.get("/{assessment_id}/results")
def get_assessment_results(
    assessment_id: str,
    user=Depends(require_auth),
):
    """
    Fetch complete results for a specific assessment including:
    - Scores and pressure level
    - User answers (MCQ + text)
    - Emotion summary
    """
    try:
        return AssessmentService.get_assessment_results(
            user_id=user["id"],
            assessment_id=assessment_id,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(e),
        )


# -------------------------------------------------
# GET ASSESSMENT HISTORY
# -------------------------------------------------
@router.get("/history")
def get_assessment_history(user=Depends(require_auth)):
    """
    Fetch all completed assessments for the authenticated user.
    Returns list sorted by completion date (newest first).
    """
    try:
        return AssessmentService.get_assessment_history(user["id"])
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )
