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
    
    print(f"\n[EmotionRouter] ✅ Received emotion batch - user: {user_id}, assessment: {payload.assessment_id}, snapshots: {len(payload.snapshots)}")

    # 1️⃣ Validate active assessment
    assessment = AssessmentService.get_active_assessment(user_id=user_id)

    if not assessment:
        print(f"[EmotionRouter] ❌ No active assessment for user {user_id}")
        raise HTTPException(
            status_code=403,
            detail="No active assessment for user",
        )

    if str(assessment["assessment_id"]) != str(payload.assessment_id):
        print(f"[EmotionRouter] ❌ Assessment mismatch - expected: {assessment['assessment_id']}, got: {payload.assessment_id}")
        raise HTTPException(
            status_code=403,
            detail="Assessment mismatch",
        )

    print(f"[EmotionRouter] ✅ Assessment validated: {assessment['assessment_id']}")

    # 2️⃣ Get or create emotion session
    session = EmotionService.get_or_create_emotion_session(
        assessment_id=str(payload.assessment_id),
        user_id=user_id,
    )
    
    print(f"[EmotionRouter] ✅ Emotion session ready: {session['id']}")

    # 3️⃣ Insert snapshots
    EmotionService.insert_snapshots(
        session_id=session["id"],
        snapshots=[s.dict() for s in payload.snapshots],
    )
    
    print(f"[EmotionRouter] ✅ Inserted {len(payload.snapshots)} emotion snapshots\n")

    return {"status": "accepted"}
