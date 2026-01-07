import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { ProgressBar } from "@/components/Questionnaire/ProgressBar";
import { QuestionCard } from "@/components/Questionnaire/QuestionCard";

import { useAssessment } from "@/hooks/useAssessment";

export default function Questionnaire() {
  const navigate = useNavigate();

  const {
    questions,
    currentQuestion,
    currentIndex,
    answers,

    isLoading,
    isSubmitting,
    isLastQuestion,
    progressPercent,

    start,
    selectOption,
    setTextAnswer,
    next,
    previous,
    submit,
    result,
    error,
  } = useAssessment();

  /* ----------------------------------
     Start / Resume assessment on mount
  ----------------------------------- */
  useEffect(() => {
    start().catch(() => {
      alert("Unable to start assessment.");
      navigate("/dashboard");
    });
  }, [start, navigate]);

  /* ----------------------------------
     Redirect on successful submit
  ----------------------------------- */
  useEffect(() => {
    if (result) {
      navigate("/results");
    }
  }, [result, navigate]);

  /* ----------------------------------
     UI states
  ----------------------------------- */
  if (isLoading || !currentQuestion) {
    return (
      <Container className="py-16 max-w-3xl">
        <p className="text-gray-600">Loading assessment…</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="py-16 max-w-3xl">
        <p className="text-red-600">
          Something went wrong. Please restart the assessment.
        </p>
      </Container>
    );
  }

  const currentAnswer = answers[currentQuestion.id];
  const hasOptions =
    Array.isArray(currentQuestion.options) &&
    currentQuestion.options.length > 0;

  const isAnswered =
    typeof currentAnswer === "number" ||
    (typeof currentAnswer === "string" &&
      currentAnswer.trim().length > 0);

  /* ----------------------------------
     Render
  ----------------------------------- */
  return (
    <Container className="py-12 max-w-3xl">
      <ProgressBar
        current={currentIndex + 1}
        total={questions.length}
      />

      <QuestionCard
        questionNumber={currentIndex + 1}
        totalQuestions={questions.length}
        question={currentQuestion.question_text}
        description={currentQuestion.description}
      >
        {/* -------- MCQ QUESTIONS -------- */}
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
                  onChange={() =>
                    selectOption(currentQuestion.id, option.id)
                  }
                  className="accent-teal-600"
                />
                <span>{option.text}</span>
              </label>
            ))}
          </div>
        )}

        {/* -------- FREE TEXT QUESTIONS -------- */}
        {!hasOptions && (
          <textarea
            className="w-full mt-6 p-4 border rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
            rows={6}
            placeholder="Type your answer here…"
            value={(currentAnswer as string) || ""}
            onChange={(e) =>
              setTextAnswer(currentQuestion.id, e.target.value)
            }
          />
        )}
      </QuestionCard>

      {/* -------- NAVIGATION -------- */}
      <div className="flex justify-between mt-8">
        <Button
          variant="secondary"
          onClick={previous}
          disabled={currentIndex === 0}
        >
          Previous
        </Button>

        {isLastQuestion ? (
          <Button
            onClick={submit}
            disabled={!isAnswered || isSubmitting}
          >
            {isSubmitting ? "Submitting…" : "Submit"}
          </Button>
        ) : (
          <Button onClick={next} disabled={!isAnswered}>
            Next
          </Button>
        )}
      </div>
    </Container>
  );
}
