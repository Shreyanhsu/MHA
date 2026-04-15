import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Container } from "@/components/Common/Container";

export default function ProcessingResult() {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const assessmentId = (location.state as any)?.assessmentId;
    
    if (!assessmentId) {
      // No assessment ID, redirect to home
      navigate("/", { replace: true });
      return;
    }

    // Simulate processing delay for better UX (minimum 1.5s to show the animation)
    const timer = setTimeout(() => {
      navigate(`/results/${assessmentId}`, { replace: true });
    }, 1500);

    return () => clearTimeout(timer);
  }, [navigate, location.state]);

  return (
    <Container className="py-20 max-w-2xl">
      <div className="text-center">
        {/* Animated Icon */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            {/* Outer spinning ring */}
            <div className="w-24 h-24 rounded-full border-4 border-teal-200 border-t-teal-600 animate-spin" />
            
            {/* Inner pulsing circle */}
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-16 h-16 rounded-full bg-teal-100 animate-pulse flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-teal-600"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Text Content */}
        <h1 className="text-3xl font-bold text-gray-900 mb-4">
          Analyzing Your Results
        </h1>
        <p className="text-lg text-gray-600 mb-2">
          Processing your assessment data...
        </p>
        <p className="text-sm text-gray-500">
          This will only take a moment
        </p>

        {/* Progress Dots */}
        <div className="mt-8 flex justify-center gap-2">
          <div className="w-2 h-2 rounded-full bg-teal-600 animate-bounce" style={{ animationDelay: "0ms" }} />
          <div className="w-2 h-2 rounded-full bg-teal-600 animate-bounce" style={{ animationDelay: "150ms" }} />
          <div className="w-2 h-2 rounded-full bg-teal-600 animate-bounce" style={{ animationDelay: "300ms" }} />
        </div>
      </div>
    </Container>
  );
}
