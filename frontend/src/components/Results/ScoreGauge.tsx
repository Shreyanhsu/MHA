import React from 'react';

interface ScoreGaugeProps {
  score: number; // 0-100
  label: string;
  description?: string;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({
  score,
  label,
  description,
}) => {
  // Determine color based on score
  let color = 'bg-green-500';      // 0-30
  if (score > 30 && score <= 60) color = 'bg-yellow-500';   // 31-60
  if (score > 60 && score <= 80) color = 'bg-orange-500';   // 61-80
  if (score > 80) color = 'bg-red-500';                    // 81-100

  let severity = 'Low';
  if (score > 30 && score <= 60) severity = 'Moderate';
  if (score > 60 && score <= 80) severity = 'High';
  if (score > 80) severity = 'Critical';

  return (
    <div className="flex flex-col items-center justify-center py-12">
      {/* Score Number */}
      <div className="mb-6">
        <p className="text-7xl font-bold text-gray-900">{score}</p>
        <p className="text-center text-sm text-gray-600 mt-2">out of 100</p>
      </div>

      {/* Progress Bar */}
      <div className="w-full max-w-md mb-6">
        <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
          <div
            className={`h-4 rounded-full transition-all duration-500 ${color}`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      {/* Label & Severity */}
      <p className="text-2xl font-semibold text-gray-900">{label}</p>
      <p className={`text-lg font-medium mt-2 ${
        severity === 'Low' ? 'text-green-600' :
        severity === 'Moderate' ? 'text-yellow-600' :
        severity === 'High' ? 'text-orange-600' :
        'text-red-600'
      }`}>
        {severity} Concern
      </p>

      {description && (
        <p className="text-center text-gray-600 mt-4 max-w-md">
          {description}
        </p>
      )}
    </div>
  );
};
