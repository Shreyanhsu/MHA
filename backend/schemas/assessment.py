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
    question_id: int
    selected_option_id: Optional[int] = None
    answer_text: Optional[str] = None

    @model_validator(mode="after")
    def validate_answer(self):
        if self.selected_option_id is None and self.answer_text is None:
            raise ValueError(
                "Either selected_option_id or answer_text must be provided"
            )

        if self.selected_option_id is not None and self.answer_text is not None:
            raise ValueError(
                "Provide only one of selected_option_id or answer_text"
            )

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
