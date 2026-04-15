// src/services/assessment.service.ts

import { assessmentApi } from "@/lib/api";


import type{
  AssessmentQuestionAPI,
  StartAssessmentResponse,
  SubmitAssessmentPayload,
  SubmitAssessmentResponse,
} from "@/types/assessment.api";


/**
 * Fetch active assessment questions
 * GET /assessments/questions
 */
export const fetchAssessmentQuestions = async (): Promise<
  AssessmentQuestionAPI[]
> => {
  const { data } = await assessmentApi.get<AssessmentQuestionAPI[]>(
    "/assessments/questions"
  );
  return data;
};

/**
 * Start a new assessment session
 * POST /assessments/start
 */
export const startAssessment = async (): Promise<StartAssessmentResponse> => {
  const { data } = await assessmentApi.post<StartAssessmentResponse>(
    "/assessments/start"
  );
  return data;
};

/**
 * Submit assessment answers
 * POST /assessments/{assessment_id}/submit
 */
export const submitAssessment = async (
  assessmentId: string,
  payload: SubmitAssessmentPayload
): Promise<SubmitAssessmentResponse> => {
  const { data } = await assessmentApi.post<SubmitAssessmentResponse>(
    `/assessments/${assessmentId}/submit`,
    payload
  );
  return data;
};

/**
 * Fetch active assessment session
 * GET /assessments/active
 */
export const getActiveAssessment = async (): Promise<{
  assessment_id: string;
  started_at: string;
}> => {
  const { data } = await assessmentApi.get("/assessments/active");
  return data;
};

/**
 * Fetch assessment results
 * GET /assessments/{assessment_id}/results
 */
export const getAssessmentResults = async (assessmentId: string) => {
  const { data } = await assessmentApi.get(`/assessments/${assessmentId}/results`);
  return data;
};

/**
 * Fetch assessment history
 * GET /assessments/history
 */
export const getAssessmentHistory = async () => {
  const { data } = await assessmentApi.get("/assessments/history");
  return data;
};

