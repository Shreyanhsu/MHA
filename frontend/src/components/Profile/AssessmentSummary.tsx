interface AssessmentSummaryProps {
  totalAssessments: number;
  loading?: boolean;
}

export function AssessmentSummary({ totalAssessments, loading }: AssessmentSummaryProps) {
  if (loading) {
    return (
      <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8 text-center">
        <p className="text-gray-600">Loading...</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8 text-center">
      <p className="text-sm font-medium text-gray-600 mb-2">Total Assessments</p>
      <p className="text-5xl font-bold text-gray-900">{totalAssessments}</p>
      <p className="text-sm text-gray-500 mt-2">Completed</p>
    </div>
  );
}
