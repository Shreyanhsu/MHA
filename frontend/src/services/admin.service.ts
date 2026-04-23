import { assessmentApi } from "@/lib/api";

// -------------------------------------------------
// TYPES
// -------------------------------------------------
export interface AdminStats {
  total_users: number;
  total_assessments: number;
  avg_score: number;
  high_risk_users: number;
}

export interface AdminUser {
  id: string;
  full_name: string;
  email: string;
  college_name: string | null;
  course_name: string | null;
  course_year: number | null;
  created_at: string;
  total_assessments: number;
  latest_score: number | null;
  latest_pressure_level: string | null;
}

export interface PaginatedUsers {
  users: AdminUser[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminAssessment {
  id: string;
  user_id: string;
  user_name: string;
  started_at: string;
  completed_at: string;
  total_score: number | null;
  normalized_score: number | null;
  pressure_level: string | null;
}

export interface PaginatedAssessments {
  assessments: AdminAssessment[];
  total: number;
  page: number;
  page_size: number;
}

export interface AdminQuestion {
  id: number;
  question_text: string;
  category: string;
  question_type: string;
  max_score: number;
  is_reverse_scored: boolean;
  is_active: boolean;
  created_at: string;
  options: { id: number; option_text: string; option_value: number }[];
}

export interface EmotionFrequency {
  emotion: string;
  count: number;
}

export interface EmotionData {
  frequency: EmotionFrequency[];
  dominant_emotion: string;
  total_snapshots: number;
  monthly_trends: Record<string, Record<string, number>>;
}

export interface HighRiskUser {
  user_id: string;
  full_name: string;
  email: string;
  normalized_score: number | null;
  pressure_level: string;
  last_assessment_date: string;
  assessment_id: string;
}

export interface AnalyticsData {
  assessments_over_time: { month: string; count: number; avg_score: number }[];
  category_scores: { category: string; avg_score: number; count: number }[];
  pressure_distribution: { level: string; count: number }[];
}

// -------------------------------------------------
// API CALLS
// -------------------------------------------------

export const adminApi = {
  verify: async () => {
    const { data } = await assessmentApi.get("/admin/verify");
    return data as { is_admin: boolean; email: string };
  },

  getStats: async () => {
    const { data } = await assessmentApi.get("/admin/stats");
    return data as AdminStats;
  },

  getUsers: async (params?: { search?: string; page?: number; page_size?: number }) => {
    const { data } = await assessmentApi.get("/admin/users", { params });
    return data as PaginatedUsers;
  },

  getUserDetail: async (userId: string) => {
    const { data } = await assessmentApi.get(`/admin/users/${userId}`);
    return data;
  },

  getAssessments: async (params?: { pressure_level?: string; page?: number; page_size?: number }) => {
    const { data } = await assessmentApi.get("/admin/assessments", { params });
    return data as PaginatedAssessments;
  },

  getAssessmentDetail: async (assessmentId: string) => {
    const { data } = await assessmentApi.get(`/admin/assessments/${assessmentId}`);
    return data;
  },

  getQuestions: async () => {
    const { data } = await assessmentApi.get("/admin/questions");
    return data as { questions: AdminQuestion[] };
  },

  createQuestion: async (payload: Partial<AdminQuestion>) => {
    const { data } = await assessmentApi.post("/admin/questions", payload);
    return data;
  },

  updateQuestion: async (questionId: number, payload: Partial<AdminQuestion>) => {
    const { data } = await assessmentApi.put(`/admin/questions/${questionId}`, payload);
    return data;
  },

  deleteQuestion: async (questionId: number) => {
    const { data } = await assessmentApi.delete(`/admin/questions/${questionId}`);
    return data;
  },

  createQuestionOption: async (questionId: number, payload: { option_text: string; option_value: number }) => {
    const { data } = await assessmentApi.post(`/admin/questions/${questionId}/options`, payload);
    return data;
  },

  updateQuestionOption: async (questionId: number, optionId: number, payload: { option_text?: string; option_value?: number }) => {
    const { data } = await assessmentApi.put(`/admin/questions/${questionId}/options/${optionId}`, payload);
    return data;
  },

  deleteQuestionOption: async (questionId: number, optionId: number) => {
    const { data } = await assessmentApi.delete(`/admin/questions/${questionId}/options/${optionId}`);
    return data;
  },

  getEmotions: async () => {
    const { data } = await assessmentApi.get("/admin/emotions");
    return data as EmotionData;
  },

  getHighRiskUsers: async () => {
    const { data } = await assessmentApi.get("/admin/high-risk");
    return data as { high_risk_users: HighRiskUser[]; total: number };
  },

  getAnalytics: async () => {
    const { data } = await assessmentApi.get("/admin/analytics");
    return data as AnalyticsData;
  },
};
