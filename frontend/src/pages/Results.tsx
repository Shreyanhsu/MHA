import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { Card } from "@/components/Common/Card";
import { ScoreGauge } from "@/components/Results/ScoreGauge";
import { MENTAL_HEALTH_QUESTIONS } from "@/data/questions";

type AnswerMap = Record<number, number>;

type Assessment = {
  date: string;
  score: number;
  categories: Record<string, number>;
};

/* ---------- STORAGE HELPER ---------- */
function saveAssessmentOnce(data: Assessment) {
  const existing: Assessment[] = JSON.parse(
    localStorage.getItem("assessments") || "[]"
  );

  // prevent duplicate save on re-render
  const alreadySaved = existing.some(
    (a) => a.date === data.date && a.score === data.score
  );

  if (!alreadySaved) {
    localStorage.setItem(
      "assessments",
      JSON.stringify([data, ...existing])
    );
  }
}

function Results() {
  const location = useLocation();
  const navigate = useNavigate();

  const answers: AnswerMap | undefined = location.state?.answers;

  /* ---------- REDIRECT + TOAST STATE ---------- */
  const [showToast, setShowToast] = useState(true);
  const [countdown, setCountdown] = useState(3);
  const redirectTimer = useRef<number | null>(null);

  if (!answers) {
    return (
      <Container className="py-12 text-center">
        <p className="mb-4">No assessment data found.</p>
        <Button onClick={() => navigate("/")}>Go Home</Button>
      </Container>
    );
  }

  /* ---------- SCORE CALCULATION ---------- */
  const totalQuestions = MENTAL_HEALTH_QUESTIONS.length;
  const maxScore = totalQuestions * 3;

  const obtainedScore = Object.values(answers).reduce(
    (sum, value) => sum + value,
    0
  );

  const percentageScore = Math.round(
    (obtainedScore / maxScore) * 100
  );

  /* ---------- CATEGORY INSIGHTS ---------- */
  const categoryScores: Record<string, number[]> = {};

  MENTAL_HEALTH_QUESTIONS.forEach((q) => {
    const answer = answers[q.id];
    if (!categoryScores[q.category]) {
      categoryScores[q.category] = [];
    }
    categoryScores[q.category].push(answer);
  });

  const categoryAverages = Object.entries(categoryScores).map(
    ([category, values]) => ({
      category,
      score:
        values.reduce((a, b) => a + b, 0) / values.length,
    })
  );

  /* ---------- SAVE RESULT (ONCE) ---------- */
  useEffect(() => {
    const assessment: Assessment = {
      date: new Date().toISOString().split("T")[0],
      score: percentageScore,
      categories: categoryAverages.reduce(
        (acc, item) => {
          acc[item.category] = Number(item.score.toFixed(1));
          return acc;
        },
        {} as Record<string, number>
      ),
    };

    saveAssessmentOnce(assessment);
  }, []); // run once

  /* ---------- AUTO REDIRECT LOGIC ---------- */
  useEffect(() => {
    redirectTimer.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          navigate("/dashboard");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (redirectTimer.current) {
        clearInterval(redirectTimer.current);
      }
    };
  }, [navigate]);

  /* ---------- INTERPRETATION ---------- */
  let summary = "Your mental health seems balanced overall.";

  if (percentageScore > 70) {
    summary =
      "You may be experiencing high mental pressure. Consider slowing down and seeking support.";
  } else if (percentageScore > 40) {
    summary =
      "You may be under moderate stress. Small routine changes can help.";
  }

  const suggestions = [
    "Take short breaks between study sessions",
    "Practice deep breathing or mindfulness",
    "Maintain a consistent sleep schedule",
    "Talk to someone you trust about stress",
  ];

  return (
    <Container className="py-12 max-w-4xl">
      {/* TOAST */}
      {showToast && (
        <div className="fixed top-6 right-6 bg-teal-600 text-white px-5 py-3 rounded shadow-lg flex items-center gap-4 z-50">
          <span>Assessment saved</span>
          <button
            onClick={() => setShowToast(false)}
            className="text-white font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* SCORE */}
      <ScoreGauge
        score={percentageScore}
        label="Mental Health Score"
        description={summary}
      />

      {/* CATEGORY INSIGHTS */}
      <div className="mt-12">
        <h2 className="text-2xl font-semibold mb-4">
          Category Insights
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categoryAverages.map((item) => (
            <Card key={item.category}>
              <h3 className="font-semibold capitalize">
                {item.category}
              </h3>
              <p className="text-gray-600 mt-1">
                Average score: {item.score.toFixed(1)} / 3
              </p>
            </Card>
          ))}
        </div>
      </div>

      {/* ANSWER BREAKDOWN */}
      <div className="mt-12">
        <h2 className="text-2xl font-semibold mb-4">
          Your Responses
        </h2>

        <div className="space-y-4">
          {MENTAL_HEALTH_QUESTIONS.map((q) => (
            <Card key={q.id}>
              <p className="font-medium">{q.text}</p>
              <p className="text-gray-600 mt-1">
                Your answer:{" "}
                <span className="font-semibold">
                  {q.options[answers[q.id]]}
                </span>
              </p>
            </Card>
          ))}
        </div>
      </div>

      {/* SUGGESTIONS */}
      <div className="mt-12">
        <h2 className="text-2xl font-semibold mb-4">
          Suggestions for You
        </h2>

        <ul className="list-disc list-inside text-gray-700 space-y-2">
          {suggestions.map((tip, index) => (
            <li key={index}>{tip}</li>
          ))}
        </ul>
      </div>

      {/* ACTIONS */}
      <div className="mt-12 text-center space-y-4">
        <p className="text-gray-500">
          Redirecting to dashboard in{" "}
          <span className="font-semibold">
            {countdown}
          </span>{" "}
          seconds…
        </p>

        <div className="flex justify-center gap-4">
          <Button
            variant="secondary"
            onClick={() => navigate("/")}
          >
            Back to Home
          </Button>

          <Button onClick={() => navigate("/dashboard")}>
            View Dashboard Now
          </Button>
        </div>
      </div>
    </Container>
  );
}

export default Results;
