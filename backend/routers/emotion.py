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
    user_id = user["id"]  # ✅ FIX: dict access

    assessment = AssessmentService.get_active_assessment(user_id=user_id)

    if not assessment or assessment["assessment_id"] != str(payload.assessment_id):
        raise HTTPException(
            status_code=403,
            detail="No active assessment for user",
        )

    session = EmotionService.get_active_emotion_session(
        assessment_id=str(payload.assessment_id)
    )

    if not session:
        return {
            "status": "ignored",
            "reason": "No active emotion session",
        }

    EmotionService.insert_snapshots(
        session_id=session["id"],
        snapshots=[s.dict() for s in payload.snapshots],
    )

    return {"status": "accepted"}
