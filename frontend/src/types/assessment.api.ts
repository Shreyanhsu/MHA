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
}
