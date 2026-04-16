# backend/schemas/assessment.py

from pydantic import BaseModel, model_validator
from typing import List, Optional
from datetime import datetime


# -------------------------------------------------
# QUESTION + OPTIONS (FETCH)
# -------------------------------------------------
class QuestionOption(BaseModel):
    id: int
    text: str
    value: int


class QuestionResponse(BaseModel):
    id: int
    question_text: str
    category: str
    question_type: str
    max_score: Optional[int]
    is_reverse_scored: bool
    options: List[QuestionOption]


# -------------------------------------------------
# START ASSESSMENT
# -------------------------------------------------
class StartAssessmentResponse(BaseModel):
    assessment_id: str
    started_at: datetime


# -------------------------------------------------
# SUBMIT ANSWERS (LIKERT + OPEN TEXT)
# -------------------------------------------------
class AnswerPayload(BaseModel):
    """
    Exactly ONE of the following must be provided:
    - selected_option_id (for likert questions)
    - answer_text (for open_text questions)
    """

    question_id: int
    selected_option_id: Optional[int] = None
    answer_text: Optional[str] = None

    @model_validator(mode="after")
    def validate_answer(self):
        selected = self.selected_option_id
        text = self.answer_text

        # ❌ Neither provided
        if selected is None and (text is None or not text.strip()):
            raise ValueError(
                "Either selected_option_id or non-empty answer_text must be provided"
            )

        # ❌ Both provided
        if selected is not None and text is not None:
            raise ValueError(
                "Provide only one of selected_option_id or answer_text"
            )

        # Normalize text (important for backend validation)
        if text is not None:
            self.answer_text = text.strip()

        return self


class SubmitAssessmentRequest(BaseModel):
    answers: List[AnswerPayload]


# -------------------------------------------------
# SUBMIT RESPONSE
# -------------------------------------------------
class SubmitAssessmentResponse(BaseModel):
    assessment_id: str
    total_score: int
    normalized_score: Optional[float]
    pressure_level: Optional[str]
    completed_at: datetime
    emotion_summary: Optional[dict] = None
    emotion_analysis: Optional[dict] = None
