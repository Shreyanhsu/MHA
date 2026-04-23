type Props = {
  questionNumber: number;
  totalQuestions: number;
  question: string;
  description?: string;
  category?: string;
  children: React.ReactNode;
};

const CATEGORY_LABELS: Record<string, string> = {
  mental_health: "Mental Health",
  academic_performance: "Academic Performance",
  academic_pressure: "Academic Pressure",
  mental_health_reaction: "Mental Reaction",
  social_support: "Social Support",
  lifestyle: "Lifestyle",
  protective_factors: "Moderation",
  behavioral: "Behavioral",
  open_ended: "Open Ended",
};

export function QuestionCard({
  questionNumber,
  totalQuestions,
  question,
  description,
  category,
  children,
}: Props) {
  const categoryLabel = category ? CATEGORY_LABELS[category] || category : null;

  return (
    <div className="border rounded-lg p-6 bg-white shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm text-gray-500">
          Question {questionNumber} of {totalQuestions}
        </div>
        {categoryLabel && (
          <span className="inline-block px-3 py-1 text-xs font-medium rounded-full bg-teal-100 text-teal-800">
            {categoryLabel}
          </span>
        )}
      </div>
      <h2 className="text-xl font-semibold">{question}</h2>
      {description && (
        <p className="text-gray-600 mt-1">{description}</p>
      )}
      <div className="mt-4">{children}</div>
    </div>
  );
}
