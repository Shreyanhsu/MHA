import { useState } from 'react';
import { Question } from '@/types/assessment';

interface UseQuestionnaireReturn {
  currentQuestionIndex: number;
  currentQuestion: Question | null;
  answers: { [questionId: string]: string };
  emotions: EmotionRecord[];
  progress: number;
  isCompleted: boolean;
  
  // Methods
  selectAnswer: (questionId: string, answer: string) => void;
  recordEmotion: (emotion: string, intensity: number) => void;
  moveToNext: () => void;
  moveToPrevious: () => void;
  goToQuestion: (index: number) => void;
  reset: () => void;
  getResults: () => AssessmentResults;
}

export const useQuestionnaire = (questions: Question[]): UseQuestionnaireReturn => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: string]: string }>({});
  const [emotions, setEmotions] = useState<EmotionRecord[]>([]);

  const currentQuestion = questions[currentQuestionIndex] || null;
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const isCompleted = currentQuestionIndex === questions.length - 1;

  const selectAnswer = (questionId: string, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const recordEmotion = (emotion: string, intensity: number) => {
    setEmotions(prev => [...prev, {
      timestamp: new Date(),
      emotion,
      intensity,
    }]);
  };

  const moveToNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const moveToPrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const goToQuestion = (index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentQuestionIndex(index);
    }
  };

  const reset = () => {
    setCurrentQuestionIndex(0);
    setAnswers({});
    setEmotions([]);
  };

  const getResults = (): AssessmentResults => {
    // Calculate score from answers
    let totalScore = 0;
    questions.forEach(q => {
      const selectedAnswer = q.options.find(opt => opt.value === answers[q.id]);
      if (selectedAnswer) {
        totalScore += selectedAnswer.score;
      }
    });

    // Normalize to 0-100
    const maxScore = questions.reduce((sum, q) => {
      const maxOption = q.options.reduce((max, opt) => Math.max(max, opt.score), 0);
      return sum + maxOption;
    }, 0);

    const normalizedScore = Math.round((totalScore / maxScore) * 100);

    return {
      totalScore: normalizedScore,
      answersGiven: answers,
      emotionsRecorded: emotions,
      completedAt: new Date(),
    };
  };

  return {
    currentQuestionIndex,
    currentQuestion,
    answers,
    emotions,
    progress,
    isCompleted,
    selectAnswer,
    recordEmotion,
    moveToNext,
    moveToPrevious,
    goToQuestion,
    reset,
    getResults,
  };
};
