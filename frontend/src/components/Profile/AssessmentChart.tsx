import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface AssessmentData {
  id: string;
  completed_at: string;
  normalized_score: number;
  pressure_level: string;
}

interface AssessmentChartProps {
  assessments: AssessmentData[];
  loading?: boolean;
}

export function AssessmentChart({ assessments, loading }: AssessmentChartProps) {
  if (loading) {
    return (
      <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8 h-80 flex items-center justify-center">
        <p className="text-gray-600">Loading chart...</p>
      </div>
    );
  }

  if (assessments.length === 0) {
    return (
      <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8 h-80 flex items-center justify-center">
        <p className="text-gray-600">No assessment data to display</p>
      </div>
    );
  }

  const chartData = assessments
    .map((assessment) => ({
      date: new Date(assessment.completed_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      score: assessment.normalized_score,
      fullDate: assessment.completed_at,
    }))
    .reverse();

  return (
    <div className="rounded-2xl bg-white/30 backdrop-blur-md border border-white/40 p-8">
      <h3 className="text-lg font-semibold text-gray-800 mb-6">Assessment Score Trend</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis 
            dataKey="date" 
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <YAxis 
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
            domain={[0, 100]}
          />
          <Tooltip 
            contentStyle={{
              backgroundColor: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #e5e7eb',
              borderRadius: '8px',
            }}
            formatter={(value) => [`${value}%`, 'Score']}
          />
          <Line 
            type="monotone" 
            dataKey="score" 
            stroke="#14b8a6" 
            strokeWidth={2}
            dot={{ fill: '#14b8a6', r: 4 }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
