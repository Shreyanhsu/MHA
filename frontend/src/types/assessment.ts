export interface Question {
  id: string;
  text: string;
  category?: string;
  description?: string;
  options: QuestionOption[];
}

export interface QuestionOption {
  label: string;
  value: string;
  score: number;  // Points toward final score
}

export interface EmotionRecord {
  timestamp: Date;
  emotion: string;
  intensity: number; // 1-5
}

export interface AssessmentResults {
  id?: string;
  totalScore: number; // 0-100
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  answersGiven: { [questionId: string]: string };
  emotionsRecorded: EmotionRecord[];
  completedAt: Date;
  categoryBreakdown?: { [category: string]: number };
}

export interface Assessment extends AssessmentResults {
  id: string;
  userId?: string;
}
