import { useRef } from "react";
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

const CARD_WIDTH = 296; // px — card width + gap for scroll step

const pressureColor: Record<string, string> = {
  low: "text-green-600",
  moderate: "text-amber-600",
  high: "text-red-600",
};

export function AssessmentHistoryCarousel({ assessments, loading }: AssessmentHistoryCarouselProps) {
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: "left" | "right") => {
    scrollRef.current?.scrollBy({ left: dir === "left" ? -CARD_WIDTH : CARD_WIDTH, behavior: "smooth" });
  };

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
    <div className="relative group">
      {assessments.length > 1 && (
        <>
          <button
            onClick={() => scroll("left")}
            className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-5 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-white/80 backdrop-blur-md border border-white/60 shadow-md text-gray-600 hover:text-gray-900 hover:bg-white transition-all opacity-0 group-hover:opacity-100"
            aria-label="Scroll left"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>

          <button
            onClick={() => scroll("right")}
            className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-5 z-10 w-10 h-10 flex items-center justify-center rounded-full bg-white/80 backdrop-blur-md border border-white/60 shadow-md text-gray-600 hover:text-gray-900 hover:bg-white transition-all opacity-0 group-hover:opacity-100"
            aria-label="Scroll right"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </>
      )}

      <div
        ref={scrollRef}
        className="carousel-scroll overflow-x-auto pb-4"
        style={{ scrollbarWidth: "none" }}
      >
        <style>{`.carousel-scroll::-webkit-scrollbar { display: none; }`}</style>
        <div className="flex gap-4">
          {assessments.map((assessment) => (
            <div
              key={assessment.id}
              className="flex-none w-72 p-6 rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 hover:bg-white/40 transition-all cursor-pointer"
              onClick={() => navigate(`/results/${assessment.id}`)}
            >
              <p className="text-sm text-gray-500 mb-4">
                {new Date(assessment.completed_at).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "short",
                  day: "numeric",
                })}
              </p>

              <div className="mb-4">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Score</p>
                <p className="text-4xl font-bold text-gray-900">
                  {assessment.normalized_score ?? "—"}
                  {assessment.normalized_score != null && <span className="text-xl font-medium text-gray-500">%</span>}
                </p>
              </div>

              <div className="mb-6">
                <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Pressure Level</p>
                <p className={`text-base font-semibold capitalize ${pressureColor[assessment.pressure_level] ?? "text-gray-700"}`}>
                  {assessment.pressure_level ?? "—"}
                </p>
              </div>

              <Button variant="secondary" className="w-full text-sm">
                View Details
              </Button>
            </div>
          ))}
        </div>
      </div>

      {assessments.length > 1 && (
        <p className="text-xs text-gray-400 text-center mt-2">
          {assessments.length} assessments · scroll to see all
        </p>
      )}
    </div>
  );
}
