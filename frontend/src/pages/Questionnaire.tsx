import { useState } from "react";
import { useNavigate } from "react-router-dom";

import { MENTAL_HEALTH_QUESTIONS } from "@/data/questions";
import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { ProgressBar } from "@/components/Questionnaire/ProgressBar";
import { QuestionCard } from "@/components/Questionnaire/QuestionCard";

type AnswerMap = Record<number, number>;

function Questionnaire() {
  const navigate = useNavigate();

  // current question index
  const [currentIndex, setCurrentIndex] = useState(0);

  // store answers: { questionId: optionIndex }
  const [answers, setAnswers] = useState<AnswerMap>({});

  const currentQuestion = MENTAL_HEALTH_QUESTIONS[currentIndex];
  const totalQuestions = MENTAL_HEALTH_QUESTIONS.length;

  const handleOptionSelect = (optionIndex: number) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: optionIndex,
    }));
  };

  const handleNext = () => {
    if (currentIndex < totalQuestions - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      // last question → go to results
      navigate("/results", { state: { answers } });
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  const selectedAnswer = answers[currentQuestion.id];

  return (
    <Container className="py-12 max-w-3xl">
      <ProgressBar
        current={currentIndex + 1}
        total={totalQuestions}
      />

      <QuestionCard
        questionNumber={currentIndex + 1}
        totalQuestions={totalQuestions}
        question={currentQuestion.text}
        description={currentQuestion.description}
      >
        <div className="space-y-3 mt-6">
          {currentQuestion.options.map((option, index) => (
            <button
              key={index}
              onClick={() => handleOptionSelect(index)}
              className={`w-full text-left p-4 border rounded-lg transition
                ${
                  selectedAnswer === index
                    ? "border-teal-600 bg-teal-50"
                    : "border-gray-300 hover:border-teal-400"
                }`}
            >
              {option}
            </button>
          ))}
        </div>
      </QuestionCard>

      <div className="flex justify-between mt-8">
        <Button
          variant="secondary"
          onClick={handlePrevious}
          disabled={currentIndex === 0}
        >
          Previous
        </Button>

        <Button
          onClick={handleNext}
          disabled={selectedAnswer === undefined}
        >
          {currentIndex === totalQuestions - 1
            ? "Submit"
            : "Next"}
        </Button>
      </div>
    </Container>
  );
}

export default Questionnaire;
