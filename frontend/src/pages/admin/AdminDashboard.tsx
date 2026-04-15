import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { adminApi } from "@/services/admin.service";
import type { AdminStats } from "@/services/admin.service";
import { Loader } from "@/components/Common/Loader";

const STAT_CARDS = [
  {
    key: "total_users" as const,
    label: "Total Users",
    icon: "👥",
    color: "from-blue-500 to-blue-600",
    bgGlow: "bg-blue-500/10",
    link: "/admin/users",
  },
  {
    key: "total_assessments" as const,
    label: "Total Assessments",
    icon: "📝",
    color: "from-teal-500 to-teal-600",
    bgGlow: "bg-teal-500/10",
    link: "/admin/assessments",
  },
  {
    key: "avg_score" as const,
    label: "Avg Score",
    icon: "📊",
    color: "from-purple-500 to-purple-600",
    bgGlow: "bg-purple-500/10",
    link: "/admin/analytics",
  },
  {
    key: "high_risk_users" as const,
    label: "High Risk Users",
    icon: "⚠️",
    color: "from-red-500 to-red-600",
    bgGlow: "bg-red-500/10",
    link: "/admin/risk-alerts",
  },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getStats()
      .then(setStats)
      .catch((e) => setError(e?.response?.data?.detail || "Failed to load stats"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading dashboard..." />;

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-red-400 text-sm mb-2">⚠️ {error}</p>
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-white">Dashboard</h1>
        <p className="text-sm text-gray-500 mt-1">Overview of your mental health platform</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {STAT_CARDS.map((card) => (
          <NavLink
            key={card.key}
            to={card.link}
            className="group relative overflow-hidden rounded-xl bg-gray-900 border border-gray-800 p-5 hover:border-gray-700 transition-all duration-200"
          >
            <div className={`absolute -top-4 -right-4 w-24 h-24 rounded-full ${card.bgGlow} blur-2xl opacity-50 group-hover:opacity-80 transition-opacity`} />
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl">{card.icon}</span>
                <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${card.color}`} />
              </div>
              <p className="text-2xl font-bold text-white mb-1">
                {card.key === "avg_score"
                  ? stats?.[card.key]?.toFixed(1) ?? "—"
                  : stats?.[card.key]?.toLocaleString() ?? "—"}
              </p>
              <p className="text-xs text-gray-500 font-medium">{card.label}</p>
            </div>
          </NavLink>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Quick Actions</h3>
          <div className="space-y-2">
            {[
              { label: "View High Risk Users", path: "/admin/risk-alerts", icon: "🚨" },
              { label: "Manage Questions", path: "/admin/questions", icon: "❓" },
              { label: "View Analytics", path: "/admin/analytics", icon: "📈" },
              { label: "Export Reports", path: "/admin/reports", icon: "📄" },
            ].map((action) => (
              <NavLink
                key={action.path}
                to={action.path}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-800 transition-colors group"
              >
                <span className="text-lg">{action.icon}</span>
                <span className="text-sm text-gray-400 group-hover:text-gray-200 transition-colors">
                  {action.label}
                </span>
                <svg className="w-4 h-4 ml-auto text-gray-600 group-hover:text-gray-400 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </NavLink>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-300 mb-4">Platform Health</h3>
          <div className="space-y-4">
            <HealthBar
              label="User Engagement"
              value={stats?.total_assessments ? Math.min((stats.total_assessments / Math.max(stats.total_users, 1)) * 20, 100) : 0}
              color="bg-teal-500"
            />
            <HealthBar
              label="Risk Level"
              value={stats?.high_risk_users ? Math.min((stats.high_risk_users / Math.max(stats.total_users, 1)) * 100, 100) : 0}
              color="bg-red-500"
              inverted
            />
            <HealthBar
              label="Average Wellness"
              value={stats?.avg_score ? Math.min(((5 - stats.avg_score) / 5) * 100, 100) : 50}
              color="bg-purple-500"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function HealthBar({
  label,
  value,
  color,
  inverted = false,
}: {
  label: string;
  value: number;
  color: string;
  inverted?: boolean;
}) {
  const displayValue = Math.round(value);
  const statusColor = inverted
    ? value > 30 ? "text-red-400" : "text-green-400"
    : value > 50 ? "text-green-400" : "text-yellow-400";

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs text-gray-500">{label}</span>
        <span className={`text-xs font-medium ${statusColor}`}>{displayValue}%</span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${Math.min(displayValue, 100)}%` }}
        />
      </div>
    </div>
  );
}
