import { useEffect, useState } from "react";
import { adminApi } from "@/services/admin.service";
import type { HighRiskUser } from "@/services/admin.service";
import { Loader } from "@/components/Common/Loader";

export default function AdminRiskAlerts() {
  const [users, setUsers] = useState<HighRiskUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    adminApi
      .getHighRiskUsers()
      .then((res) => {
        setUsers(res.high_risk_users);
        setTotal(res.total);
      })
      .catch((e) => setError(e?.response?.data?.detail || "Failed to load risk data"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader text="Loading risk alerts..." />;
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Risk Alerts</h1>
        <p className="text-sm text-gray-500 mt-1">
          {total} user{total !== 1 ? "s" : ""} flagged with high pressure levels
        </p>
      </div>

      {/* Alert Banner */}
      {total > 0 && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-4 flex items-start gap-3">
          <span className="text-2xl">🚨</span>
          <div>
            <p className="text-sm font-semibold text-red-400">Attention Required</p>
            <p className="text-xs text-red-400/70 mt-0.5">
              {total} user{total !== 1 ? "s have" : " has"} been identified with high stress / anxiety levels based on their latest assessment scores.
            </p>
          </div>
        </div>
      )}

      {/* Risk User Cards */}
      {users.length === 0 ? (
        <div className="rounded-xl bg-gray-900 border border-gray-800 p-12 text-center">
          <span className="text-4xl block mb-3">✅</span>
          <p className="text-gray-400 text-sm">No high-risk users detected</p>
          <p className="text-gray-600 text-xs mt-1">All users are within safe assessment thresholds</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {users.map((u) => (
            <div
              key={u.user_id}
              className="rounded-xl bg-gray-900 border border-red-500/20 p-5 relative overflow-hidden group hover:border-red-500/40 transition-all"
            >
              {/* Glow */}
              <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-red-500/10 blur-2xl group-hover:bg-red-500/20 transition-all" />

              <div className="relative">
                {/* Badge */}
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/20">
                    ⚠️ High Risk
                  </span>
                  <span className="text-xs text-gray-600">
                    {u.last_assessment_date?.slice(0, 10)}
                  </span>
                </div>

                {/* User Info */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-sm font-bold text-red-400">
                    {u.full_name?.charAt(0)?.toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{u.full_name}</p>
                    <p className="text-xs text-gray-500 truncate">{u.email}</p>
                  </div>
                </div>

                {/* Score */}
                <div className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg">
                  <div>
                    <p className="text-xs text-gray-500">Normalized Score</p>
                    <p className="text-lg font-bold text-red-400">
                      {u.normalized_score != null ? Number(u.normalized_score).toFixed(1) : "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">Pressure Level</p>
                    <p className="text-sm font-semibold text-red-400 capitalize">{u.pressure_level}</p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
