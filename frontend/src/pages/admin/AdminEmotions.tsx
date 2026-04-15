import { useEffect, useState } from "react";
import { adminApi } from "@/services/admin.service";
import type { EmotionData } from "@/services/admin.service";
import { Loader } from "@/components/Common/Loader";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend,
} from "recharts";

const EMOTION_COLORS: Record<string, string> = {
  happy: "#22c55e",
  sad: "#3b82f6",
  angry: "#ef4444",
  fearful: "#f59e0b",
  disgusted: "#a855f7",
  surprised: "#06b6d4",
  neutral: "#6b7280",
};

export default function AdminEmotions() {
  const [data, setData] = useState<EmotionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getEmotions()
      .then(setData)
      .catch((e) => setError(e?.response?.data?.detail || "Failed to load emotion data"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading emotion analytics..." />;
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-red-400 text-sm mb-2">{error}</p>
          <button onClick={() => window.location.reload()} className="text-xs text-teal-400 hover:text-teal-300 underline">Retry</button>
        </div>
      </div>
    );
  }
  if (!data) return null;

  // Build monthly trend chart data
  const months = Object.keys(data.monthly_trends).sort();
  const allEmotions = new Set<string>();
  months.forEach((m) => Object.keys(data.monthly_trends[m]).forEach((e) => allEmotions.add(e)));
  const trendData = months.map((m) => ({
    month: m,
    ...data.monthly_trends[m],
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Emotion Analytics</h1>
        <p className="text-sm text-gray-500 mt-1">{data.total_snapshots} total emotion snapshots captured</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-5">
          <p className="text-xs text-gray-500 mb-1">Dominant Emotion</p>
          <p className="text-xl font-bold text-white capitalize">{data.dominant_emotion}</p>
        </div>
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-5">
          <p className="text-xs text-gray-500 mb-1">Total Snapshots</p>
          <p className="text-xl font-bold text-white">{data.total_snapshots.toLocaleString()}</p>
        </div>
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-5">
          <p className="text-xs text-gray-500 mb-1">Unique Emotions</p>
          <p className="text-xl font-bold text-white">{data.frequency.length}</p>
        </div>
      </div>

      {/* Emotion Frequency Bar Chart */}
      <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
        <h3 className="text-sm font-semibold text-gray-300 mb-4">Emotion Frequency</h3>
        {data.frequency.length === 0 ? (
          <div className="flex items-center justify-center h-[200px] text-gray-600 text-sm">No emotion data yet</div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.frequency}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="emotion" tick={{ fill: "#9ca3af", fontSize: 12 }} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} />
              <Tooltip
                contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: 8 }}
                labelStyle={{ color: "#e5e7eb" }}
              />
              <Bar
                dataKey="count"
                radius={[4, 4, 0, 0]}
                fill="#14b8a6"
              >
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Emotion Trends Over Time */}
      {trendData.length > 0 && (
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Emotion Trends Over Time</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="month" tick={{ fill: "#9ca3af", fontSize: 12 }} />
              <YAxis tick={{ fill: "#9ca3af", fontSize: 12 }} />
              <Tooltip
                contentStyle={{ backgroundColor: "#111827", border: "1px solid #374151", borderRadius: 8 }}
                labelStyle={{ color: "#e5e7eb" }}
              />
              <Legend />
              {Array.from(allEmotions).map((emotion) => (
                <Line
                  key={emotion}
                  type="monotone"
                  dataKey={emotion}
                  name={emotion}
                  stroke={EMOTION_COLORS[emotion] || "#6b7280"}
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Frequency Table */}
      <div className="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Emotion</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Count</th>
              <th className="text-right px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Percentage</th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Distribution</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800/50">
            {data.frequency.map((item) => {
              const pct = data.total_snapshots > 0 ? (item.count / data.total_snapshots) * 100 : 0;
              return (
                <tr key={item.emotion} className="hover:bg-gray-800/50 transition-colors">
                  <td className="px-4 py-3 text-gray-200 capitalize font-medium">{item.emotion}</td>
                  <td className="px-4 py-3 text-right text-gray-300">{item.count.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-gray-400">{pct.toFixed(1)}%</td>
                  <td className="px-4 py-3">
                    <div className="h-2 bg-gray-800 rounded-full overflow-hidden w-32">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(pct, 100)}%`,
                          backgroundColor: EMOTION_COLORS[item.emotion] || "#6b7280",
                        }}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
