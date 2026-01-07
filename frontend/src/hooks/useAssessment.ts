// src/hooks/useAssessment.ts

import { useCallback, useMemo, useState } from "react";
import {
  fetchAssessmentQuestions,
  startAssessment,
  submitAssessment,
  getActiveAssessment,
} from "@/services/assessment.service";

import type {
  AssessmentQuestionAPI,
  SubmitAssessmentPayload,
  SubmitAssessmentResponse,
} from "@/types/assessment.api";

/**
 * Answers map
 * - MCQ   → optionId (number)
 * - TEXT  → string
 */
type AnswerValue = number | string;
type AnswerMap = Record<number, AnswerValue>;

export interface UseAssessmentState {
  // data
  questions: AssessmentQuestionAPI[];
  currentQuestion: AssessmentQuestionAPI | null;
  currentIndex: number;
  answers: AnswerMap;
  assessmentId: string | null;
  result: SubmitAssessmentResponse | null;

  // status flags
  isLoading: boolean;
  isSubmitting: boolean;
  error: unknown | null;

  // progress
  progressPercent: number;
  isLastQuestion: boolean;

  // actions
  start: () => Promise<void>;
  selectOption: (questionId: number, optionId: number) => void;
  setTextAnswer: (questionId: number, text: string) => void;
  next: () => void;
  previous: () => void;
  submit: () => Promise<void>;
  reset: () => void;
}

/**
 * useAssessment
 *
 * Backend-driven assessment orchestration.
 * Backend is the source of truth for session state.
 */
export const useAssessment = (): UseAssessmentState => {
  /* -----------------------------
   * State
   * ----------------------------- */
  const [questions, setQuestions] = useState<AssessmentQuestionAPI[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitAssessmentResponse | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<unknown | null>(null);

  /* -----------------------------
   * Derived state
   * ----------------------------- */
  const currentQuestion = useMemo(
    () => questions[currentIndex] ?? null,
    [questions, currentIndex]
  );

  const progressPercent = useMemo(() => {
    if (questions.length === 0) return 0;
    return Math.round(((currentIndex + 1) / questions.length) * 100);
  }, [currentIndex, questions.length]);

  const isLastQuestion = useMemo(
    () => currentIndex === questions.length - 1,
    [currentIndex, questions.length]
  );

  /* -----------------------------
   * Actions
   * ----------------------------- */

  /**
   * Start or resume assessment
   * 1. Try GET /assessments/active
   * 2. Else POST /assessments/start
   */
  const start = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const questionsRes = await fetchAssessmentQuestions();
      setQuestions(questionsRes);

      try {
        const active = await getActiveAssessment();
        setAssessmentId(active.assessment_id);
      } catch {
        const started = await startAssessment();
        setAssessmentId(started.assessment_id);
      }

      setCurrentIndex(0);
      setAnswers({});
      setResult(null);
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Select MCQ option
   */
  const selectOption = useCallback((questionId: number, optionId: number) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  }, []);

  /**
   * Set text answer
   */
  const setTextAnswer = useCallback((questionId: number, text: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: text,
    }));
  }, []);

  const next = useCallback(() => {
    setCurrentIndex((prev) =>
      prev < questions.length - 1 ? prev + 1 : prev
    );
  }, [questions.length]);

  const previous = useCallback(() => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  /**
   * Submit assessment
   */
  const submit = useCallback(async () => {
    if (!assessmentId) {
      throw new Error("No active assessment session");
    }

    setIsSubmitting(true);
    setError(null);

    const payload: SubmitAssessmentPayload = {
      answers: Object.entries(answers).map(([questionId, value]) =>
        typeof value === "number"
          ? {
              question_id: Number(questionId),
              selected_option_id: value,
            }
          : {
              question_id: Number(questionId),
              answer_text: value,
            }
      ),
    };

    try {
      const res = await submitAssessment(assessmentId, payload);
      setResult(res);
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, [assessmentId, answers]);

  const reset = useCallback(() => {
    setQuestions([]);
    setCurrentIndex(0);
    setAnswers({});
    setAssessmentId(null);
    setResult(null);
    setError(null);
    setIsLoading(false);
    setIsSubmitting(false);
  }, []);

  /* -----------------------------
   * Public API
   * ----------------------------- */
  return {
    questions,
    currentQuestion,
    currentIndex,
    answers,
    assessmentId,
    result,

    isLoading,
    isSubmitting,
    error,

    progressPercent,
    isLastQuestion,

    start,
    selectOption,
    setTextAnswer,
    next,
    previous,
    submit,
    reset,
  };
};
