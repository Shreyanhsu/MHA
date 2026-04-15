from pydantic import BaseModel, Field
from typing import List
from datetime import datetime
from uuid import UUID

ALLOWED_EMOTIONS = {
    "happy", "sad", "angry", "fear", "disgust", "surprise",
    "neutral", "focused", "confused", "frustrated", "anxious"
}

class EmotionSnapshotIn(BaseModel):
    emotion: str = Field(..., description="Emotion label")
    confidence: float = Field(..., ge=0.0, le=1.0)
    timestamp: datetime

    def validate_emotion(self):
        if self.emotion not in ALLOWED_EMOTIONS:
            raise ValueError("Invalid emotion label")
        return self


class EmotionSnapshotBatchIn(BaseModel):
    assessment_id: UUID
    snapshots: List[EmotionSnapshotIn]
