import { useNavigate } from "react-router-dom";
import { Button } from "@/components/Common/Button";

interface AssessmentHistoryItem {
  id: string;
  completed_at: string;
  normalized_score: number;
  pressure_level: string;
}

interface AssessmentHistoryCarouselProps {
  assessments: AssessmentHistoryItem[];
  loading?: boolean;
}

export function AssessmentHistoryCarousel({ assessments, loading }: AssessmentHistoryCarouselProps) {
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="rounded-2xl bg-white/20 backdrop-blur-md border border-white/40 p-8 text-center">
        <p className="text-gray-600">Loading history...</p>
      </div>
    );
  }

  if (assessments.length === 0) {
    return (
      <div className="p-8 rounded-2xl bg-white/20 backdrop-blur-md border border-white/40 text-center">
        <p className="text-gray-600">No assessments yet</p>
        <p className="text-sm text-gray-500 mt-2">
          Complete your first assessment to start tracking your mental health journey.
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="overflow-x-auto pb-4 scrollbar-hide">
        <div className="flex gap-4 min-w-min">
          {assessments.map((assessment) => (
            <div
              key={assessment.id}
              className="flex-shrink-0 w-full sm:w-[calc(50%-0.5rem)] lg:w-[calc(25%-0.75rem)] min-w-[280px] p-6 rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 hover:bg-white/40 transition-all cursor-pointer"
              onClick={() => navigate(`/results/${assessment.id}`)}
            >
              <p className="text-sm text-gray-500 mb-3">
                {new Date(assessment.completed_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
              
              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-1">Score</p>
                <p className="text-3xl font-semibold text-gray-900">
                  {assessment.normalized_score}%
                </p>
              </div>

              <div className="mb-4">
                <p className="text-sm text-gray-600 mb-1">Pressure Level</p>
                <p className="text-lg font-semibold capitalize text-teal-600">
                  {assessment.pressure_level}
                </p>
              </div>

              <Button variant="secondary" className="w-full">
                View Details
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
