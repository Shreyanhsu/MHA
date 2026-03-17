import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Container } from "@/components/Common/Container";
import { Button } from "@/components/Common/Button";
import { useAssessment } from "@/hooks/useAssessment";
import { getAssessmentHistory } from "@/services/assessment.service";

export default function Dashboard() {
  const navigate = useNavigate();
  const { start, isLoading } = useAssessment();
  const [history, setHistory] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await getAssessmentHistory();
        setHistory(data);
      } catch (error) {
        console.error("Failed to fetch history:", error);
      } finally {
        setLoadingHistory(false);
      }
    };
    fetchHistory();
  }, []);

  const handleStartAssessment = async () => {
    try {
      await start();              // ✅ backend session + questions
      navigate("/questionnaire"); // ✅ safe navigation
    } catch (error) {
      // Let global error handling deal with this (401, network, etc.)
      console.error("Failed to start assessment", error);
    }
  };

  return (
    <Container className="pt-16 pb-32 max-w-5xl">
      
      {/* HEADER */}
      <div className="mb-14">
        <h1 className="text-4xl font-semibold text-gray-900">
          Welcome back
        </h1>
        <p className="mt-4 text-gray-600 max-w-3xl leading-relaxed">
          This dashboard helps you monitor changes in mental pressure,
          emotional wellbeing, and academic stress over time. The goal is
          early awareness — not judgment — so that challenges can be
          identified before they affect academic performance.
        </p>
      </div>

      {/* PRIMARY ACTIONS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-20">
        <ActionCard
          title="Take a new assessment"
          description="Assess current stress levels, emotional state, and academic pressure using a structured, research-driven questionnaire."
          actionLabel={isLoading ? "Starting..." : "Start Assessment"}
          onClick={handleStartAssessment}
          disabled={isLoading}
        />

        <ActionCard
          title="Assessment History"
          description="View your past assessments and track changes in your mental health over time."
          actionLabel={`View History (${history.length})`}
          onClick={() => {/* Scroll to history section */}}
          muted
        />
      </div>

      {/* RESEARCH CONTEXT */}
      <div className="mb-20 rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8 shadow-sm">
        <h2 className="text-xl font-semibold text-gray-800 mb-4">
          Why this assessment matters
        </h2>
        <p className="text-gray-600 leading-relaxed">
          Research consistently shows that mental health factors such as
          stress, anxiety, sleep quality, and emotional wellbeing have a
          measurable impact on academic focus, memory retention, motivation,
          and long-term performance. By tracking these factors systematically,
          institutions and students can identify risk patterns early and
          respond proactively.
        </p>
      </div>

      {/* DIMENSIONS */}
      <div className="mb-20">
        <h2 className="text-xl font-semibold text-gray-800 mb-6">
          What is being tracked
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <InfoCard
            title="Mental Health Indicators"
            items={[
              "Perceived stress levels",
              "Emotional stability and mood",
              "Anxiety and cognitive load",
            ]}
          />

          <InfoCard
            title="Academic & External Factors"
            items={[
              "Academic workload and pressure",
              "Sleep quality and daily routine",
              "Social and environmental support",
            ]}
          />
        </div>
      </div>

      {/* ASSESSMENT HISTORY */}
      <div className="mb-20">
        <h2 className="text-2xl font-semibold text-gray-800 mb-6">
          Assessment History
        </h2>
        
        {loadingHistory ? (
          <p className="text-gray-600">Loading history...</p>
        ) : history.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white/20 backdrop-blur-md border border-white/40 text-center">
            <p className="text-gray-600">No completed assessments yet.</p>
            <p className="text-sm text-gray-500 mt-2">Complete your first assessment to start tracking your mental health journey.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((assessment) => (
              <div
                key={assessment.id}
                className="p-6 rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 hover:bg-white/40 transition-all cursor-pointer"
                onClick={() => navigate(`/results/${assessment.id}`)}
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm text-gray-500">
                      {new Date(assessment.completed_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                    <div className="mt-2 flex items-center gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Score</p>
                        <p className="text-2xl font-semibold text-gray-900">
                          {assessment.normalized_score}%
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Pressure Level</p>
                        <p className="text-lg font-semibold capitalize text-teal-600">
                          {assessment.pressure_level}
                        </p>
                      </div>
                    </div>
                  </div>
                  <Button variant="secondary">
                    View Details
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LONGITUDINAL EMPHASIS */}
      <div className="max-w-3xl text-gray-600 leading-relaxed">
        <p>
          Mental wellbeing is not static. Changes across weeks or semesters
          often reveal more than a single snapshot. This platform is designed
          to support longitudinal tracking so that patterns, improvements, or
          emerging risks can be identified with clarity.
        </p>
      </div>
    </Container>
  );
}

/* ---------- COMPONENTS ---------- */

function ActionCard({
  title,
  description,
  actionLabel,
  onClick,
  muted = false,
  disabled = false,
}: {
  title: string;
  description: string;
  actionLabel: string;
  onClick: () => void;
  muted?: boolean;
  disabled?: boolean;
}) {
  return (
    <div
      className={`
        rounded-2xl border border-white/40
        bg-white/20 backdrop-blur-md
        px-8 py-8
        shadow-[0_20px_60px_-30px_rgba(0,0,0,0.25)]
        transition-all duration-300
        hover:shadow-[0_30px_80px_-30px_rgba(0,0,0,0.35)]
        hover:-translate-y-[2px]
        ${muted ? "opacity-80" : ""}
      `}
    >
      <h2 className="text-xl font-semibold text-gray-800">
        {title}
      </h2>

      <p className="mt-3 text-gray-600">
        {description}
      </p>

      <Button
        className="mt-6"
        onClick={onClick}
        disabled={disabled}
      >
        {actionLabel}
      </Button>
    </div>
  );
}

function InfoCard({
  title,
  items,
}: {
  title: string;
  items: string[];
}) {
  return (
    <div className="rounded-2xl bg-white/20 backdrop-blur-md border border-white/40 px-6 py-6">
      <h3 className="text-lg font-semibold text-gray-800 mb-4">
        {title}
      </h3>
      <ul className="space-y-2 text-gray-600 text-sm list-disc list-inside">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
