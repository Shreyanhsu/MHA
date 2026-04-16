// src/types/assessment.api.ts

/* -----------------------------------
 * GET /assessments/questions
 * ----------------------------------- */

export interface AssessmentQuestionAPI {
  id: number;
  question_text: string;
  category: string;
  question_type: string;
  max_score: number;
  is_reverse_scored: boolean;
  description?: string;
  options: AssessmentOptionAPI[];
}

export interface AssessmentOptionAPI {
  id: number;
  text: string;
  value: number;
}

/* -----------------------------------
 * POST /assessments/start
 * ----------------------------------- */

export interface StartAssessmentResponse {
  assessment_id: string;
  started_at: string;
}

/* -----------------------------------
 * POST /assessments/{assessment_id}/submit
 * ----------------------------------- */

export interface SubmitAssessmentPayload {
  answers: {
    question_id: number;
    selected_option_id?: number;
    answer_text?: string;
  }[];
}

export interface SubmitAssessmentResponse {
  assessment_id: string;
  total_score: number;
  normalized_score: number;
  pressure_level: string;
  completed_at: string;
  emotion_summary?: Record<string, number> | null;
  emotion_analysis?: {
    category_scores: Record<string, number>;
    category_labels: Record<string, string>;
    primary_emotion: string;
    confidence: number;
    risk_level: string;
    insight: string;
    facial_dominant: string | null;
  } | null;
}
