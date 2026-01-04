type Props = {
  questionNumber: number;
  totalQuestions: number;
  question: string;
  description?: string;
  children: React.ReactNode;
};

export function QuestionCard({
  questionNumber,
  totalQuestions,
  question,
  description,
  children,
}: Props) {
  return (
    <div className="border rounded-lg p-6 bg-white shadow-sm">
      <div className="text-sm text-gray-500 mb-1">
        Question {questionNumber} of {totalQuestions}
      </div>
      <h2 className="text-xl font-semibold">{question}</h2>
      {description && (
        <p className="text-gray-600 mt-1">{description}</p>
      )}
      <div className="mt-4">{children}</div>
    </div>
  );
}
