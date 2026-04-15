import { useEffect, useState } from "react";
import { adminApi } from "@/services/admin.service";
import type { AnalyticsData } from "@/services/admin.service";
import { Loader } from "@/components/Common/Loader";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";

const PIE_COLORS = ["#14b8a6", "#facc15", "#ef4444"];

export default function AdminAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getAnalytics()
      .then(setData)
      .catch((e) => setError(e?.response?.data?.detail || "Failed to load analytics"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading analytics..." />;
  if (error) return <ErrorFallback message={error} />;
  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">Platform-wide assessment and category insights</p>
      </div>

      {/* Line Chart – Assessments Over Time */}
      <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Assessments Over Time</h3>
        {data.assessments_over_time.length === 0 ? (
          <EmptyState message="No assessment data yet" />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data.assessments_over_time}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="month" tick={{ fill: "#9ca3af", fontSize: 12 }} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} />
              <Tooltip
                contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: 8 }}
                labelStyle={{ color: "#e5e7eb" }}
                itemStyle={{ color: "#14b8a6" }}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="count"
                name="Assessments"
                stroke="#14b8a6"
                strokeWidth={2}
                dot={{ r: 4, fill: "#14b8a6" }}
                activeDot={{ r: 6 }}
              />
              <Line
                type="monotone"
                dataKey="avg_score"
                name="Avg Score"
                stroke="#8b5cf6"
                strokeWidth={2}
                dot={{ r: 4, fill: "#8b5cf6" }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart – Category Scores */}
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Category Scores</h3>
          {data.category_scores.length === 0 ? (
            <EmptyState message="No category data yet" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.category_scores}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis
                  dataKey="category"
                  tick={{ fill: "#9ca3af", fontSize: 10 }}
                  angle={-20}
                  textAnchor="end"
                  height={60}
                />
                <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: 8 }}
                  labelStyle={{ color: "#e5e7eb" }}
                />
                <Bar dataKey="avg_score" name="Avg Score" fill="#14b8a6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie Chart – Pressure Distribution */}
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Pressure Level Distribution</h3>
          {data.pressure_distribution.every((d) => d.count === 0) ? (
            <EmptyState message="No pressure data yet" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.pressure_distribution}
                  dataKey="count"
                  nameKey="level"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  innerRadius={50}
                  paddingAngle={4}
                  label={(props: any) =>
                    `${props.name ?? ""} ${((props.percent ?? 0) * 100).toFixed(0)}%`
                  }
                >
                  {data.pressure_distribution.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: 8 }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-[200px] text-gray-600 text-sm">
      {message}
    </div>
  );
}

function ErrorFallback({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center min-h-[400px]">
      <div className="text-center">
        <p className="text-red-400 text-sm mb-2">⚠️ {message}</p>
        <button
          onClick={() => window.location.reload()}
          className="text-xs text-teal-400 hover:text-teal-300 underline"
        >
          Retry
        </button>
      </div>
    </div>
  );
}
