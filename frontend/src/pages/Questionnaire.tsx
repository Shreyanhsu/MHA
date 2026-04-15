import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { ProgressBar } from "@/components/Questionnaire/ProgressBar";
import { QuestionCard } from "@/components/Questionnaire/QuestionCard";

import { useAssessment } from "@/hooks/useAssessment";
import {
  startWebcamEmotionSource,
  stopWebcamEmotionSource,
} from "@/emotion/webcamEmotionSource";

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
    start,
    selectOption,
    setTextAnswer,
    next,
    previous,
    submit,
    result,
    error,
    assessmentId,
  } = useAssessment();

  /* ---------------- START ASSESSMENT ---------------- */
  useEffect(() => {
    start().catch(() => {
      alert("Unable to start assessment.");
      navigate("/");
    });
  }, [start, navigate]);

  /* ---------------- START WEBCAM + EMOTION ---------------- */
  useEffect(() => {
    if (!assessmentId) return;

    startWebcamEmotionSource().catch(
      (err) => {
        console.error("Webcam / Emotion init failed:", err);
      }
    );

    return () => {
      stopWebcamEmotionSource();
    };
  }, [assessmentId]);

  /* ---------------- REDIRECT ON SUBMIT ---------------- */
  useEffect(() => {
    if (result) {
      stopWebcamEmotionSource();
      console.log("Submission response:", result);
      console.log("Navigating to ID:", result.assessment_id);
      if (result.assessment_id) {
        navigate(`/results/${result.assessment_id}`);
      } else {
        console.error("Missing assessment_id in submit response", result);
      }
    }
  }, [result, navigate]);

  const currentAnswer = currentQuestion
    ? answers[currentQuestion.id]
    : undefined;

  const hasOptions =
    (currentQuestion?.options?.length ?? 0) > 0;

  const isAnswered =
    typeof currentAnswer === "number" ||
    (typeof currentAnswer === "string" &&
      currentAnswer.trim().length > 0);

  const errorMessage = error instanceof Error ? error.message : 'Something went wrong.';

  return (
    <Container className="py-12 max-w-3xl">
      {isLoading && <p className="text-center">Loading…</p>}

      {!isLoading && error ? (
        <p className="text-red-600 text-center">
          {errorMessage}
        </p>
      ) : null}

      {!isLoading && !error && currentQuestion && (
        <>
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
            {hasOptions ? (
              <div className="space-y-3 mt-6">
                {currentQuestion.options.map((option) => (
                  <label
                    key={option.id}
                    className={`flex items-center gap-3 p-4 border rounded-lg cursor-pointer ${
                      currentAnswer === option.id
                        ? "border-teal-600 bg-teal-50"
                        : "border-gray-300"
                    }`}
                  >
                    <input
                      type="radio"
                      checked={currentAnswer === option.id}
                      onChange={() =>
                        selectOption(
                          currentQuestion.id,
                          option.id
                        )
                      }
                    />
                    <span>{option.text}</span>
                  </label>
                ))}
              </div>
            ) : (
              <textarea
                className="w-full mt-6 p-4 border rounded-lg"
                rows={6}
                value={(currentAnswer as string) || ""}
                onChange={(e) =>
                  setTextAnswer(
                    currentQuestion.id,
                    e.target.value
                  )
                }
              />
            )}
          </QuestionCard>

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
                Submit
              </Button>
            ) : (
              <Button
                onClick={next}
                disabled={!isAnswered}
              >
                Next
              </Button>
            )}
          </div>
        </>
      )}
    </Container>
  );
}
