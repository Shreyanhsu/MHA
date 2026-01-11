from fastapi import APIRouter, Depends, HTTPException, status
from schemas.emotion import EmotionSnapshotBatchIn
from core.auth_dependencies import require_auth
from services.emotion_service import EmotionService
from services.assessment_service import AssessmentService

router = APIRouter(prefix="/emotion", tags=["Emotion"])


@router.post("/snapshots", status_code=status.HTTP_202_ACCEPTED)
def ingest_emotion_snapshots(
    payload: EmotionSnapshotBatchIn,
    user: dict = Depends(require_auth),
):
    user_id = user["id"]

    # 1️⃣ Validate active assessment
    assessment = AssessmentService.get_active_assessment(user_id=user_id)

    if not assessment:
        raise HTTPException(
            status_code=403,
            detail="No active assessment for user",
        )

    if str(assessment["assessment_id"]) != str(payload.assessment_id):
        raise HTTPException(
            status_code=403,
            detail="Assessment mismatch",
        )

    # 2️⃣ Get or create emotion session (🔥 FIX)
    session = EmotionService.get_or_create_emotion_session(
        assessment_id=str(payload.assessment_id),
        user_id=user_id,
    )

    # 3️⃣ Insert snapshots
    EmotionService.insert_snapshots(
        session_id=session["id"],
        snapshots=[s.dict() for s in payload.snapshots],
    )

    return {"status": "accepted"}
