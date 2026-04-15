import type { Question } from '@/types/assessment';

interface ScoreBreakdown {
  totalScore: number;  // 0-100
  normalizedScore: number;
  severity: 'Low' | 'Moderate' | 'High' | 'Critical';
  categoryBreakdown: { [category: string]: number };
}

/**
 * Calculate final assessment score
 * @param questions - All questions in questionnaire
 * @param answers - User's selected answers
 * @returns Score breakdown
 */
export const calculateAssessmentScore = (
  questions: Question[],
  answers: { [questionId: string]: string }
): ScoreBreakdown => {
  let totalScore = 0;
  let maxScore = 0;
  const categoryScores: { [key: string]: number } = {};
  const categoryMaxes: { [key: string]: number } = {};

  questions.forEach(question => {
    const selectedOption = question.options.find(opt => opt.value === answers[question.id]);
    const optionScore = selectedOption?.score || 0;
    const maxOptionScore = Math.max(...question.options.map(opt => opt.score));

    totalScore += optionScore;
    maxScore += maxOptionScore;

    // Track by category
    if (question.category) {
      categoryScores[question.category] = (categoryScores[question.category] || 0) + optionScore;
      categoryMaxes[question.category] = (categoryMaxes[question.category] || 0) + maxOptionScore;
    }
  });

  const normalizedScore = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;

  // Determine severity
  let severity: 'Low' | 'Moderate' | 'High' | 'Critical' = 'Low';
  if (normalizedScore > 30 && normalizedScore <= 60) severity = 'Moderate';
  if (normalizedScore > 60 && normalizedScore <= 80) severity = 'High';
  if (normalizedScore > 80) severity = 'Critical';

  // Normalize category scores
  const normalizedCategoryScores: { [key: string]: number } = {};
  Object.keys(categoryScores).forEach(category => {
    const max = categoryMaxes[category];
    normalizedCategoryScores[category] = max > 0 
      ? Math.round((categoryScores[category] / max) * 100)
      : 0;
  });

  return {
    totalScore,
    normalizedScore,
    severity,
    categoryBreakdown: normalizedCategoryScores,
  };
};
