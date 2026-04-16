import { useEffect, useMemo, useState, lazy, Suspense } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getAssessmentResults } from "@/services/assessment.service";
import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { ScoreGauge } from "@/components/Results/ScoreGauge";
import { ResultsPageSkeleton, ChartSkeleton } from "@/components/Common/SkeletonLoader";
import ErrorPage from "@/pages/ErrorPage";

// Lazy load heavy chart components
const Charts = lazy(() => import("@/components/Results/Charts"));

// ─── Types ────────────────────────────────────────────────────────────────────

interface McqAnswer {
  question_id: number;
  question_text: string;
  category: string;
  selected_option: string;
  raw_score: number;
  final_score: number;
}

interface TextAnswer {
  question_id: number;
  question_text: string;
  category: string;
  answer_text: string;
}

interface EmotionAnalysis {
  category_scores: Record<string, number>;
  category_labels: Record<string, string>;
  primary_emotion: string;
  confidence: number;
  risk_level: string;
  insight: string;
  facial_dominant: string | null;
}

interface AssessmentResult {
  assessment_id: string;
  completed_at: string;
  total_score: number;
  normalized_score: number;
  pressure_level: string;
  mcq_answers: McqAnswer[];
  text_answers: TextAnswer[];
  emotion_summary: Record<string, number> | null;
  emotion_analysis: EmotionAnalysis | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const LIKERT_MAX = 5;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(cat: string) {
  return cat.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function pressureStyle(level: string) {
  if (level === "low")
    return { bg: "bg-green-50/80", text: "text-green-700", border: "border-green-200", dot: "bg-green-500" };
  if (level === "moderate")
    return { bg: "bg-amber-50/80", text: "text-amber-700", border: "border-amber-200", dot: "bg-amber-500" };
  return { bg: "bg-red-50/80", text: "text-red-700", border: "border-red-200", dot: "bg-red-500" };
}

function scoreColor(score: number) {
  if (score > 70) return "text-red-600";
  if (score > 40) return "text-amber-600";
  return "text-green-600";
}

function categoryInsight(category: string, pct: number): string {
  const label = fmt(category);
  if (pct >= 70)
    return `High scores in ${label} indicate significant stress in this area. This deserves your attention.`;
  if (pct >= 40)
    return `Moderate ${label} scores suggest some stress. Small improvements here will help.`;
  return `Your ${label} scores look healthy. Keep maintaining these positive patterns.`;
}

function buildRecommendations(
  pressure: string,
  cats: { category: string; pct: number }[]
): { title: string; body: string }[] {
  const recs: { title: string; body: string }[] = [];

  if (pressure === "high") {
    recs.push({
      title: "Take Regular Breaks",
      body: "Try the Pomodoro technique: 25 min focus, 5 min break. Short pauses prevent burnout and boost focus.",
    });
    recs.push({
      title: "Practice Mindfulness",
      body: "Even 5 minutes of deep breathing or meditation daily can measurably reduce cortisol and perceived stress.",
    });
  } else if (pressure === "moderate") {
    recs.push({
      title: "Build Healthy Routines",
      body: "Consistent sleep, meal, and study schedules reduce perceived stress. Predictability creates mental safety.",
    });
  }

  for (const { category, pct } of cats) {
    if (pct < 70) continue;
    if (category === "anxiety" || category.includes("mental") || category.includes("health")) {
      recs.push({
        title: "Seek Professional Support",
        body: "Consider speaking with your campus counselor. Relaxation techniques and professional guidance can help manage anxiety.",
      });
    } else if (category === "mood" || category.includes("academic") || category.includes("study")) {
      recs.push({
        title: "Academic Balance",
        body: "Break large assignments into daily milestones. Celebrate small wins — momentum is more sustainable than marathon sessions.",
      });
    } else if (category === "social" || category.includes("support")) {
      recs.push({
        title: "Build Your Support Network",
        body: "Reach out to friends, family, or a campus counselor. Social connection is one of the strongest buffers against mental health decline.",
      });
    } else if (category === "lifestyle" || category.includes("sleep")) {
      recs.push({
        title: "Improve Sleep Hygiene",
        body: "Aim for 7–9 hours. Avoid screens 1 hour before bed and keep a consistent sleep schedule, even on weekends.",
      });
    }
  }

  if (recs.length === 0) {
    recs.push({
      title: "Maintain Your Balance",
      body: "You're doing well. Stay consistent with your healthy habits and check in with yourself regularly.",
    });
    recs.push({
      title: "Keep Up Self-Care",
      body: "Regular exercise, quality sleep, and strong social bonds are the foundation of sustained mental wellbeing.",
    });
  }

  return recs.slice(0, 4);
}

function emotionColor(name: string): { bg: string; text: string; ring: string; hex: string } {
  const n = name.toLowerCase();
  if (n === "happy")     return { bg: "bg-green-100",  text: "text-green-700",  ring: "ring-green-300",  hex: "#16a34a" };
  if (n === "surprised") return { bg: "bg-blue-100",   text: "text-blue-700",   ring: "ring-blue-300",   hex: "#2563eb" };
  if (n === "neutral")   return { bg: "bg-gray-100",   text: "text-gray-600",   ring: "ring-gray-300",   hex: "#6b7280" };
  if (n === "sad")       return { bg: "bg-indigo-100", text: "text-indigo-700", ring: "ring-indigo-300", hex: "#4338ca" };
  if (n === "fearful")   return { bg: "bg-purple-100", text: "text-purple-700", ring: "ring-purple-300", hex: "#7c3aed" };
  if (n === "angry")     return { bg: "bg-red-100",    text: "text-red-700",    ring: "ring-red-300",    hex: "#dc2626" };
  if (n === "disgusted") return { bg: "bg-orange-100", text: "text-orange-700", ring: "ring-orange-300", hex: "#ea580c" };
  if (n === "contempt")  return { bg: "bg-yellow-100", text: "text-yellow-700", ring: "ring-yellow-300", hex: "#d97706" };
  return { bg: "bg-teal-100", text: "text-teal-700", ring: "ring-teal-300", hex: "#0d9488" };
}

function emotionInsight(name: string, pct: number): { label: string; body: string } {
  const n = name.toLowerCase();
  const intensity = pct > 50 ? "strongly" : pct > 25 ? "moderately" : "mildly";
  const map: Record<string, { label: string; body: string }> = {
    happy:     { label: "Positive State",  body: `You appeared ${intensity} happy during the assessment. This is a healthy emotional indicator and suggests good resilience.` },
    surprised: { label: "Alert / Curious", body: `A ${intensity} surprised expression suggests heightened alertness. This can indicate engagement or unexpected stress reactions.` },
    neutral:   { label: "Calm & Stable",   body: `A predominantly neutral expression signals emotional stability. You likely processed questions in a composed, reflective state.` },
    sad:       { label: "Low Mood",        body: `Signs of ${intensity} sadness were detected. This may reflect emotional fatigue, low motivation, or underlying distress.` },
    fearful:   { label: "Anxiety / Worry", body: `${intensity.charAt(0).toUpperCase() + intensity.slice(1)} fear signals suggest anxiety or apprehension — common under academic or social pressure.` },
    angry:     { label: "Frustration",     body: `${intensity.charAt(0).toUpperCase() + intensity.slice(1)} anger detected. This may indicate frustration with academic workload, environment, or unmet expectations.` },
    disgusted: { label: "Aversion",        body: `A ${intensity} disgust expression can reflect strong negative reactions to specific situations or thought patterns.` },
    contempt:  { label: "Detachment",      body: `${intensity.charAt(0).toUpperCase() + intensity.slice(1)} contempt may signal disengagement or feelings of being unsupported in your environment.` },
  };
  return map[n] ?? { label: "Detected Emotion", body: `The emotion "${name}" was ${intensity} detected during the assessment.` };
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
        const stateData = location.state as any;
        const assessmentId = urlAssessmentId || stateData?.assessmentId;

        if (!assessmentId) {
          setError("No assessment ID provided");
          setLoading(false);
          return;
        }

        const data = await getAssessmentResults(assessmentId);
        setResult(data);
        setLoading(false);
      } catch (err: any) {
        setError(err.message || "Failed to load assessment results");
        setLoading(false);
      }
    };

    fetchResults();
  }, [urlAssessmentId, location.state]);

  // ─── Derived data (memoised) ──────────────────────────────────────────────

  const categoryData = useMemo(() => {
    // Prefer mapped category_scores from emotion_analysis (4 clean categories)
    if (result?.emotion_analysis?.category_scores) {
      const scores = result.emotion_analysis.category_scores;
      const labels = result.emotion_analysis.category_labels || {};
      return Object.entries(scores)
        .filter(([, avg]) => avg > 0)
        .map(([category, average]) => {
          const pct = Math.round((average / LIKERT_MAX) * 100);
          return {
            category,
            label: labels[category] || fmt(category),
            average: parseFloat(average.toFixed(2)),
            pct,
          };
        });
    }
    // Fallback: compute from raw mcq_answers
    if (!result?.mcq_answers?.length) return [];
    const map: Record<string, { total: number; count: number }> = {};
    for (const ans of result.mcq_answers) {
      const cat = ans.category || "unknown";
      if (!map[cat]) map[cat] = { total: 0, count: 0 };
      map[cat].total += ans.final_score;
      map[cat].count += 1;
    }
    return Object.entries(map)
      .filter(([cat]) => cat !== "unknown")
      .map(([category, { total, count }]) => {
        const average = parseFloat((total / count).toFixed(2));
        const pct = Math.round((average / LIKERT_MAX) * 100);
        return { category, label: fmt(category), average, pct };
      });
  }, [result]);

  const emotionData = useMemo(() => {
    if (!result?.emotion_summary) return [];
    return Object.entries(result.emotion_summary)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        value: parseFloat((value * 100).toFixed(1)),
      }));
  }, [result]);

  const ea = result?.emotion_analysis ?? null;

  const recommendations = useMemo(
    () => (result ? buildRecommendations(result.pressure_level, categoryData) : []),
    [result, categoryData]
  );

  // ─── Loading ──────────────────────────────────────────────────────────────

  if (loading) {
    return <ResultsPageSkeleton />;
  }

  // ─── Error ────────────────────────────────────────────────────────────────

  if (error || !result) {
    return (
      <ErrorPage
        message={error ?? "No assessment data found."}
        onRetry={() => window.location.reload()}
      />
    );
  }

  // ─── Computed display values ──────────────────────────────────────────────

  const ps = pressureStyle(result.pressure_level);
  const totalAnswered = (result.mcq_answers?.length ?? 0) + (result.text_answers?.length ?? 0);

  const scoreNote =
    result.normalized_score > 70
      ? "You may be experiencing significant mental pressure. Please consider seeking support."
      : result.normalized_score > 40
      ? "You're under moderate stress. Small, consistent changes can make a big difference."
      : "Your mental health looks balanced. Keep up your positive routines.";

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <Container className="py-12 max-w-5xl">

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <div className="mb-10">
        <h1 className="text-4xl font-bold text-gray-900">Your Assessment Results</h1>
        <p className="text-gray-500 mt-2">
          Completed on{" "}
          {new Date(result.completed_at).toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* ── SUMMARY CARDS ──────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <div className="rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 p-6">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Mental Health Score</p>
          <p className={`text-5xl font-bold ${scoreColor(result.normalized_score)}`}>
            {result.normalized_score}
            <span className="text-2xl font-normal text-gray-400">%</span>
          </p>
          <p className="text-sm text-gray-600 mt-3 leading-snug">{scoreNote}</p>
        </div>

        <div className={`rounded-2xl backdrop-blur-md border p-6 ${ps.bg} ${ps.border}`}>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Pressure Level</p>
          <div className="flex items-center gap-2 mb-1">
            <span className={`w-3 h-3 rounded-full flex-none ${ps.dot}`} />
            <p className={`text-3xl font-bold capitalize ${ps.text}`}>{result.pressure_level}</p>
          </div>
          <p className="text-sm text-gray-600 mt-2 leading-snug">
            {result.pressure_level === "low" && "You're managing stress well. Keep it up!"}
            {result.pressure_level === "moderate" && "Some stress is present. Focus on balance and rest."}
            {result.pressure_level === "high" && "High stress detected. Consider seeking support soon."}
          </p>
        </div>

        <div className="rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 p-6">
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Questions Answered</p>
          <p className="text-5xl font-bold text-gray-900">{totalAnswered}</p>
          <p className="text-sm text-gray-600 mt-3 leading-snug">
            {result.mcq_answers?.length ?? 0} MCQ · {result.text_answers?.length ?? 0} open-ended
          </p>
        </div>
      </div>

      {/* ── SCORE GAUGE ────────────────────────────────────────────────────── */}
      <ScoreGauge
        score={result.normalized_score}
        label="Overall Mental Health Score"
        description={scoreNote}
      />

      {/* ── CHARTS (LAZY LOADED) ───────────────────────────────────────────── */}
      <Suspense fallback={<ChartSkeleton />}>
        <Charts
          categoryData={categoryData}
          emotionData={emotionData}
          emotionColor={emotionColor}
          LIKERT_MAX={LIKERT_MAX}
        />
      </Suspense>

      {/* ── CATEGORY INSIGHTS ──────────────────────────────────────────────── */}
      {categoryData.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">Category Insights</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categoryData.map(({ category, label, average, pct }) => {
              const barColor =
                pct >= 70 ? "bg-red-500" : pct >= 40 ? "bg-amber-500" : "bg-green-500";
              const textColor =
                pct >= 70 ? "text-red-600" : pct >= 40 ? "text-amber-600" : "text-green-600";
              return (
                <div
                  key={category}
                  className="rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 p-5"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold text-gray-800">{label}</h3>
                    <span className={`text-sm font-bold ${textColor}`}>
                      {average} / {LIKERT_MAX}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-3">
                    <div
                      className={`h-2 rounded-full ${barColor}`}
                      style={{ width: `${Math.min(pct, 100)}%` }}
                    />
                  </div>
                  <p className="text-sm text-gray-600 leading-snug">
                    {categoryInsight(category, pct)}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── DERIVED EMOTION ANALYSIS ──────────────────────────────────────── */}
      {ea && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">Emotional State Analysis</h2>
          <p className="text-sm text-gray-500 mb-6">
            Derived from your questionnaire responses
            {ea.facial_dominant && " and supported by facial expression data"}
          </p>

          {/* Primary Emotion + Risk + Confidence */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className={`rounded-2xl backdrop-blur-md border p-6 ${
              ea.primary_emotion === "stable"
                ? "bg-green-50/80 border-green-200"
                : ea.risk_level === "High"
                ? "bg-red-50/80 border-red-200"
                : "bg-amber-50/80 border-amber-200"
            }`}>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Primary Emotion</p>
              <p className={`text-3xl font-bold capitalize ${
                ea.primary_emotion === "stable"
                  ? "text-green-700"
                  : ea.risk_level === "High"
                  ? "text-red-700"
                  : "text-amber-700"
              }`}>
                {ea.primary_emotion}
              </p>
              {ea.facial_dominant && (
                <p className="text-xs text-gray-500 mt-2">
                  Facial signal: <span className="capitalize font-medium text-gray-600">{ea.facial_dominant}</span>
                </p>
              )}
            </div>

            <div className={`rounded-2xl backdrop-blur-md border p-6 ${
              ea.risk_level === "Low"
                ? "bg-green-50/80 border-green-200"
                : ea.risk_level === "Moderate"
                ? "bg-amber-50/80 border-amber-200"
                : "bg-red-50/80 border-red-200"
            }`}>
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Risk Level</p>
              <p className={`text-3xl font-bold ${
                ea.risk_level === "Low"
                  ? "text-green-700"
                  : ea.risk_level === "Moderate"
                  ? "text-amber-700"
                  : "text-red-700"
              }`}>
                {ea.risk_level}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                Based on category scores and overall assessment
              </p>
            </div>

            <div className="rounded-2xl bg-white/40 backdrop-blur-md border border-white/50 p-6">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Confidence</p>
              <p className="text-3xl font-bold text-gray-800">
                {Math.round(ea.confidence * 100)}%
              </p>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-3">
                <div
                  className="h-2 rounded-full bg-teal-500 transition-all"
                  style={{ width: `${Math.round(ea.confidence * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Insight Text */}
          {ea.insight && (
            <div className="rounded-2xl bg-indigo-50/70 backdrop-blur-md border border-indigo-100 p-6">
              <h3 className="font-semibold text-indigo-800 mb-2">Assessment Insight</h3>
              <p className="text-sm text-indigo-700 leading-relaxed">{ea.insight}</p>
            </div>
          )}
        </div>
      )}

      {/* ── FACIAL EMOTION DETAILS (secondary) ─────────────────────────────── */}
      {emotionData.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold text-gray-800 mb-2">Facial Expression Data</h2>
          <p className="text-sm text-gray-500 mb-6">
            Secondary signal captured during your assessment
          </p>

          <div className="flex flex-wrap gap-3 mb-6">
            {emotionData.slice(0, 3).map(({ name, value }, i) => {
              const ec = emotionColor(name);
              const labels = ["Dominant", "Secondary", "Tertiary"];
              return (
                <div
                  key={name}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full ring-1 ${ec.bg} ${ec.ring}`}
                >
                  <span className={`text-xs font-medium ${ec.text} opacity-70`}>
                    {labels[i]}
                  </span>
                  <span className={`text-sm font-bold capitalize ${ec.text}`}>{name}</span>
                  <span className={`text-xs ${ec.text} opacity-80`}>{value}%</span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {emotionData.map(({ name, value }) => {
              const ec = emotionColor(name);
              const insight = emotionInsight(name, value);
              return (
                <div
                  key={name}
                  className={`rounded-2xl border p-5 ${ec.bg} ring-1 ${ec.ring}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className={`text-xs font-semibold uppercase tracking-wide ${ec.text} opacity-70`}>
                      {insight.label}
                    </span>
                    <span className={`text-sm font-bold ${ec.text}`}>{value}%</span>
                  </div>
                  <p className={`text-base font-bold capitalize mb-2 ${ec.text}`}>{name}</p>
                  <p className="text-sm text-gray-600 leading-snug">{insight.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── PERSONALISED RECOMMENDATIONS ──────────────────────────────────── */}
      {recommendations.length > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Personalised Recommendations
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {recommendations.map(({ title, body }, i) => (
              <div
                key={i}
                className="rounded-2xl bg-teal-50/70 backdrop-blur-md border border-teal-100 p-5"
              >
                <h3 className="font-semibold text-teal-800 mb-2">{title}</h3>
                <p className="text-sm text-teal-700 leading-relaxed">{body}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── OPEN-ENDED RESPONSES ───────────────────────────────────────────── */}
      {(result.text_answers?.length ?? 0) > 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Your Open-ended Responses
          </h2>
          <div className="space-y-4">
            {result.text_answers.map((ans) => (
              <div
                key={ans.question_id}
                className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/50 p-5"
              >
                <p className="font-medium text-gray-800 mb-2">{ans.question_text}</p>
                <p className="text-gray-700 italic leading-relaxed">"{ans.answer_text}"</p>
                <span className="inline-block mt-3 text-xs text-gray-500 bg-gray-100 rounded-full px-3 py-0.5">
                  {fmt(ans.category)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── ACTIONS ────────────────────────────────────────────────────────── */}
      <div className="mt-14 flex flex-col sm:flex-row justify-center gap-4">
        <Button variant="secondary" onClick={() => navigate("/profile")}>
          View History
        </Button>
        <Button onClick={() => navigate("/")}>Back to Dashboard</Button>
      </div>

    </Container>
  );
}
