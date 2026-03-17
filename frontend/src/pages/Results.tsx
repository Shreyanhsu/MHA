import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getAssessmentResults } from "@/services/assessment.service";
import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { Card } from "@/components/Common/Card";
import { ScoreGauge } from "@/components/Results/ScoreGauge";

interface AssessmentResult {
  assessment_id: string;
  completed_at: string;
  total_score: number;
  normalized_score: number;
  pressure_level: string;
  mcq_answers: Array<{
    question_id: number;
    question_text: string;
    category: string;
    selected_option: string;
    raw_score: number;
    final_score: number;
  }>;
  text_answers: Array<{
    question_id: number;
    question_text: string;
    category: string;
    answer_text: string;
  }>;
  emotion_summary: Record<string, number> | null;
}

export default function Results() {
  const location = useLocation();
  const navigate = useNavigate();
  const { assessmentId: urlAssessmentId } = useParams();

  const [result, setResult] = useState<AssessmentResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchResults = async () => {
      try {
        // Try to get assessment ID from navigation state or URL
        const stateData = location.state as any;
        const assessmentId = stateData?.assessmentId || urlAssessmentId;

        if (!assessmentId) {
          setError("No assessment ID provided");
          setLoading(false);
          return;
        }

        // If we have result in state, use it; otherwise fetch from API
        if (stateData?.result) {
          setResult(stateData.result);
          setLoading(false);
        } else {
          const data = await getAssessmentResults(assessmentId);
          setResult(data);
          setLoading(false);
        }
      } catch (err: any) {
        console.error("Failed to fetch results:", err);
        setError(err.message || "Failed to load assessment results");
        setLoading(false);
      }
    };

    fetchResults();
  }, [location.state, urlAssessmentId]);

  if (loading) {
    return (
      <Container className="py-12 text-center">
        <p>Loading results...</p>
      </Container>
    );
  }

  if (error || !result) {
    return (
      <Container className="py-12 text-center">
        <p className="mb-4 text-red-600">{error || "No assessment data found."}</p>
        <Button onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
      </Container>
    );
  }

  // Calculate category averages
  const categoryScores: Record<string, number[]> = {};
  result.mcq_answers.forEach((ans) => {
    if (!categoryScores[ans.category]) {
      categoryScores[ans.category] = [];
    }
    categoryScores[ans.category].push(ans.final_score);
  });

  const categoryAverages = Object.entries(categoryScores).map(
    ([category, scores]) => ({
      category,
      average: scores.reduce((a, b) => a + b, 0) / scores.length,
    })
  );

  // Interpretation
  let summary = "Your mental health seems balanced overall.";
  if (result.normalized_score > 70) {
    summary =
      "You may be experiencing high mental pressure. Consider slowing down and seeking support.";
  } else if (result.normalized_score > 40) {
    summary =
      "You may be under moderate stress. Small routine changes can help.";
  }

  const suggestions = [
    "Take short breaks between study sessions",
    "Practice deep breathing or mindfulness",
    "Maintain a consistent sleep schedule",
    "Talk to someone you trust about stress",
  ];

  // Emotion analysis
  const emotionData = result.emotion_summary
    ? Object.entries(result.emotion_summary).sort((a, b) => b[1] - a[1])
    : [];
  const dominantEmotion = emotionData[0]?.[0] || null;

  return (
    <Container className="py-12 max-w-4xl">
      {/* SCORE */}
      <ScoreGauge
        score={result.normalized_score}
        label="Mental Health Score"
        description={summary}
      />

      {/* PRESSURE LEVEL */}
      <div className="mt-8 p-6 rounded-2xl bg-white/40 border border-white/50 backdrop-blur-md">
        <h2 className="text-xl font-semibold mb-2">Pressure Level</h2>
        <p className="text-3xl font-bold capitalize text-teal-600">
          {result.pressure_level}
        </p>
      </div>

      {/* EMOTION SUMMARY */}
      {result.emotion_summary && Object.keys(result.emotion_summary).length > 0 && (
        <div className="mt-8">
          <h2 className="text-2xl font-semibold mb-4">Emotion Analysis</h2>
          <Card>
            <div className="mb-4">
              <h3 className="font-semibold text-lg mb-2">Dominant Emotion</h3>
              <p className="text-2xl capitalize text-teal-600">
                {dominantEmotion || "N/A"}
              </p>
            </div>
            <div>
              <h3 className="font-semibold mb-3">Emotion Distribution</h3>
              <div className="space-y-2">
                {emotionData.map(([emotion, confidence]) => (
                  <div key={emotion} className="flex items-center gap-3">
                    <span className="capitalize w-24 text-sm">{emotion}</span>
                    <div className="flex-1 bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-teal-500 h-2 rounded-full"
                        style={{ width: `${confidence * 100}%` }}
                      />
                    </div>
                    <span className="text-sm text-gray-600 w-12 text-right">
                      {(confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* CATEGORY INSIGHTS */}
      {categoryAverages.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold mb-4">Category Insights</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {categoryAverages.map((item) => (
              <Card key={item.category}>
                <h3 className="font-semibold capitalize">{item.category}</h3>
                <p className="text-gray-600 mt-1">
                  Average score: {item.average.toFixed(1)}
                </p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* MCQ ANSWERS */}
      {result.mcq_answers.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold mb-4">Your MCQ Responses</h2>
          <div className="space-y-4">
            {result.mcq_answers.map((ans) => (
              <Card key={ans.question_id}>
                <p className="font-medium">{ans.question_text}</p>
                <p className="text-gray-600 mt-1">
                  Your answer:{" "}
                  <span className="font-semibold">{ans.selected_option}</span>
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Category: {ans.category}
                </p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* TEXT ANSWERS */}
      {result.text_answers.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold mb-4">Your Text Responses</h2>
          <div className="space-y-4">
            {result.text_answers.map((ans) => (
              <Card key={ans.question_id}>
                <p className="font-medium">{ans.question_text}</p>
                <p className="text-gray-700 mt-2 italic">"{ans.answer_text}"</p>
                <p className="text-sm text-gray-500 mt-1">
                  Category: {ans.category}
                </p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* SUGGESTIONS */}
      <div className="mt-12">
        <h2 className="text-2xl font-semibold mb-4">Suggestions for You</h2>
        <ul className="list-disc list-inside text-gray-700 space-y-2">
          {suggestions.map((tip, index) => (
            <li key={index}>{tip}</li>
          ))}
        </ul>
      </div>

      {/* ACTIONS */}
      <div className="mt-12 text-center space-y-4">
        <div className="flex justify-center gap-4">
          <Button variant="secondary" onClick={() => navigate("/")}>
            Back to Home
          </Button>
          <Button onClick={() => navigate("/dashboard")}>
            View Dashboard
          </Button>
        </div>
      </div>
    </Container>
  );
}
