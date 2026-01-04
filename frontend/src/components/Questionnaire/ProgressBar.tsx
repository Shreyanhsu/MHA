type Props = {
  current: number;
  total: number;
};

export function ProgressBar({ current, total }: Props) {
  return (
    <div className="mb-6">
      <div className="text-sm text-gray-600 mb-1">
        Question {current} of {total}
      </div>
      <div className="w-full bg-gray-200 h-2 rounded">
        <div
          className="bg-teal-600 h-2 rounded"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </div>
    </div>
  );
}
