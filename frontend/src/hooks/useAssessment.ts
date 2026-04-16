// src/hooks/useAssessment.ts

import { useCallback, useMemo, useState } from "react";

import {
  fetchAssessmentQuestions,
  startAssessment,
  submitAssessment,
  getActiveAssessment,
} from "@/services/assessment.service";

import { emotionAdapter } from "@/services/emotionAdapter";
import {
  startWebcamEmotionSource,
  stopWebcamEmotionSource,
} from "@/emotion/webcamEmotionSource";

import type {
  AssessmentQuestionAPI,
  SubmitAssessmentPayload,
  SubmitAssessmentResponse,
} from "@/types/assessment.api";

// Feature flag: set to true to enable webcam-based emotion detection.
// Disabled by default to prevent tensor/model errors from blocking assessments.
const ENABLE_WEBCAM_EMOTION = false;

/* ---------------------------------------------
   TYPES
---------------------------------------------- */

type AnswerValue = number | string;
type AnswerMap = Record<number, AnswerValue>;

export interface UseAssessmentState {
  questions: AssessmentQuestionAPI[];
  currentQuestion: AssessmentQuestionAPI | null;
  currentIndex: number;
  answers: AnswerMap;
  assessmentId: string | null;
  result: SubmitAssessmentResponse | null;

  isLoading: boolean;
  isSubmitting: boolean;
  error: unknown | null;

  progressPercent: number;
  isLastQuestion: boolean;

  start: () => Promise<void>;
  selectOption: (questionId: number, optionId: number) => void;
  setTextAnswer: (questionId: number, text: string) => void;
  next: () => void;
  previous: () => void;
  submit: () => Promise<void>;
  reset: () => void;
}

/* ---------------------------------------------
   HOOK IMPLEMENTATION
---------------------------------------------- */

const useAssessment = (): UseAssessmentState => {
  /* ---------- STATE ---------- */
  const [questions, setQuestions] = useState<AssessmentQuestionAPI[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [assessmentId, setAssessmentId] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitAssessmentResponse | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<unknown | null>(null);

  /* ---------- DERIVED ---------- */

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

  const isLastLikertQuestion = useMemo(() => {
    if (!currentQuestion) return false;
    if (currentQuestion.question_type !== "likert") return false;

    return !questions
      .slice(currentIndex + 1)
      .some((q) => q.question_type === "likert");
  }, [currentQuestion, questions, currentIndex]);

  const isAnswered = useMemo(() => {
    if (!currentQuestion) return false;
    const value = answers[currentQuestion.id];

    if (currentQuestion.question_type === "likert") {
      return typeof value === "number";
    }

    if (currentQuestion.question_type === "open_text") {
      return typeof value === "string" && value.trim().length > 0;
    }

    return false;
  }, [currentQuestion, answers]);

  /* ---------- ACTIONS ---------- */

  const start = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    let id: string = "";

    try {
      const questionsRes = await fetchAssessmentQuestions();
      setQuestions(questionsRes);

      try {
        const active = await getActiveAssessment();
        id = active.assessment_id;
      } catch {
        const started = await startAssessment();
        id = started.assessment_id;
      }

      setAssessmentId(id);
      setCurrentIndex(0);
      setAnswers({});
      setResult(null);

    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setIsLoading(false);
    }

    // 🔥 START EMOTION SYSTEM — non-blocking, isolated from assessment flow
    if (ENABLE_WEBCAM_EMOTION && id) {
      try {
        emotionAdapter.start(id);
        await startWebcamEmotionSource();
      } catch (webcamErr) {
        console.warn("[useAssessment] Webcam emotion failed (non-blocking):", webcamErr);
      }
    }
  }, []);

  const next = useCallback(() => {
    if (!currentQuestion) return;

    if (!isAnswered) {
      alert("Please answer the question before proceeding.");
      return;
    }

    if (isLastLikertQuestion && ENABLE_WEBCAM_EMOTION) {
      stopWebcamEmotionSource();
      emotionAdapter.stop();
    }

    setCurrentIndex((i) =>
      i < questions.length - 1 ? i + 1 : i
    );
  }, [currentQuestion, isAnswered, isLastLikertQuestion, questions.length]);

  const previous = useCallback(() => {
    setCurrentIndex((i) => (i > 0 ? i - 1 : i));
  }, []);

  const selectOption = useCallback((questionId: number, optionId: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  }, []);

  const setTextAnswer = useCallback((questionId: number, text: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: text }));
  }, []);

  const submit = useCallback(async () => {
    if (!assessmentId) return;

    if (ENABLE_WEBCAM_EMOTION) {
      stopWebcamEmotionSource();
      emotionAdapter.stop();
    }

    for (const q of questions) {
      const v = answers[q.id];
      if (
        (q.question_type === "likert" && typeof v !== "number") ||
        (q.question_type === "open_text" &&
          (typeof v !== "string" || !v.trim()))
      ) {
        alert("Please answer all questions before submitting.");
        return;
      }
    }

    setIsSubmitting(true);
    setError(null);

    const payload: SubmitAssessmentPayload = {
      answers: questions.map((q) => {
        const value = answers[q.id];
        return q.question_type === "likert"
          ? {
              question_id: q.id,
              selected_option_id: value as number,
            }
          : {
              question_id: q.id,
              answer_text: (value as string).trim(),
            };
      }),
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
  }, [assessmentId, answers, questions]);

  const reset = useCallback(() => {
    if (ENABLE_WEBCAM_EMOTION) {
      stopWebcamEmotionSource();
      emotionAdapter.stop();
    }

    setQuestions([]);
    setCurrentIndex(0);
    setAnswers({});
    setAssessmentId(null);
    setResult(null);
    setError(null);
    setIsLoading(false);
    setIsSubmitting(false);
  }, []);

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

/* ---------------------------------------------
   ✅ EXPLICIT NAMED EXPORT (FIXES VITE ERROR)
---------------------------------------------- */

export { useAssessment };
