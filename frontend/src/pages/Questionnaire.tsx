import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { ProgressBar } from "@/components/Questionnaire/ProgressBar";
import { QuestionCard } from "@/components/Questionnaire/QuestionCard";

import {
  fetchAssessmentQuestions,
  submitAssessment,
} from "@/services/assessment.service";

import { useAssessment } from "@/hooks/useAssessment";

import type {
  AssessmentQuestionAPI,
  SubmitAssessmentPayload,
} from "@/types/assessment.api";

type AnswerValue = number | string;
type AnswerMap = Record<number, AnswerValue>;

export default function Questionnaire() {
  const navigate = useNavigate();
  const { assessmentId, completeAssessment } = useAssessment();

  const [questions, setQuestions] = useState<AssessmentQuestionAPI[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const currentAnswer = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;

  /* -------------------------------
     Load questions
  -------------------------------- */
  useEffect(() => {
    const loadQuestions = async () => {
      try {
        const data = await fetchAssessmentQuestions();
        setQuestions(data);
      } catch (err) {
        console.error("Failed to load questions", err);
        alert("Unable to load assessment questions.");
        navigate("/dashboard");
      } finally {
        setLoading(false);
      }
    };

    loadQuestions();
  }, [navigate]);

  /* -------------------------------
     Answer handlers
  -------------------------------- */
  const handleOptionSelect = (optionId: number) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionId,
    }));
  };

  const handleTextChange = (value: string) => {
    if (!currentQuestion) return;
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: value,
    }));
  };

  /* -------------------------------
     Navigation
  -------------------------------- */
  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  /* -------------------------------
     Submit assessment
  -------------------------------- */
  const handleSubmit = async () => {
    if (!assessmentId) {
      alert("Assessment session expired. Please start again.");
      navigate("/dashboard");
      return;
    }

    const payload: SubmitAssessmentPayload = {
      answers: Object.entries(answers).map(([question_id, value]) => ({
        question_id: Number(question_id),
        ...(typeof value === "number"
          ? { selected_option_id: value }
          : { text_answer: value }),
      })),
    };

    try {
      setSubmitting(true);
      const result = await submitAssessment(assessmentId, payload);
      completeAssessment(result);
      navigate("/results");
    } catch (err: any) {
      console.error("Submission failed", err);

      if (err?.response?.status === 401 || err?.response?.status === 404) {
        alert("Assessment session expired. Please start again.");
        navigate("/dashboard");
      } else {
        alert("Failed to submit assessment.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  /* -------------------------------
     UI states
  -------------------------------- */
  if (loading) {
    return (
      <Container className="py-16 max-w-3xl">
        <p className="text-gray-600">Loading questions…</p>
      </Container>
    );
  }

  if (!currentQuestion) {
    return (
      <Container className="py-16 max-w-3xl">
        <p className="text-red-600">No questions available.</p>
      </Container>
    );
  }

  const isAnswered =
    typeof currentAnswer === "number" ||
    (typeof currentAnswer === "string" &&
      currentAnswer.trim().length > 0);

  const hasOptions =
    Array.isArray(currentQuestion.options) &&
    currentQuestion.options.length > 0;

  /* -------------------------------
     Render
  -------------------------------- */
  return (
    <Container className="py-12 max-w-3xl">
      <ProgressBar current={currentIndex + 1} total={totalQuestions} />

      <QuestionCard
        questionNumber={currentIndex + 1}
        totalQuestions={totalQuestions}
        question={currentQuestion.question_text}
        description={currentQuestion.description}
      >
        {/* ---------- MCQ QUESTIONS ---------- */}
        {hasOptions && (
          <div className="space-y-3 mt-6">
            {currentQuestion.options.map((option) => (
              <label
                key={option.id}
                className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer transition
                  ${
                    currentAnswer === option.id
                      ? "border-teal-600 bg-teal-50"
                      : "border-gray-300 hover:border-teal-400"
                  }`}
              >
                <input
                  type="radio"
                  checked={currentAnswer === option.id}
                  onChange={() => handleOptionSelect(option.id)}
                />
                <span>{option.text}</span>
              </label>
            ))}
          </div>
        )}

        {/* ---------- FREE TEXT QUESTIONS ---------- */}
        {!hasOptions && (
          <textarea
            className="w-full mt-6 p-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            rows={6}
            placeholder="Type your answer here…"
            value={(currentAnswer as string) || ""}
            onChange={(e) => handleTextChange(e.target.value)}
          />
        )}
      </QuestionCard>

      {/* ---------- NAVIGATION ---------- */}
      <div className="flex justify-between mt-8">
        <Button
          variant="secondary"
          onClick={handlePrevious}
          disabled={currentIndex === 0}
        >
          Previous
        </Button>

        {currentIndex === totalQuestions - 1 ? (
          <Button
            onClick={handleSubmit}
            disabled={!isAnswered || submitting}
          >
            {submitting ? "Submitting…" : "Submit"}
          </Button>
        ) : (
          <Button onClick={handleNext} disabled={!isAnswered}>
            Next
          </Button>
        )}
      </div>
    </Container>
  );
}
