import { useEffect, useState, useCallback } from "react";
import { adminApi } from "@/services/admin.service";
import type { AdminAssessment } from "@/services/admin.service";
import { Loader } from "@/components/Common/Loader";

const PRESSURE_OPTIONS = ["", "low", "moderate", "high"];

export default function AdminAssessments() {
  const [assessments, setAssessments] = useState<AdminAssessment[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const pageSize = 20;

  const fetchAssessments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getAssessments({
        pressure_level: filter || undefined,
        page,
        page_size: pageSize,
      });
      setAssessments(res.assessments);
      setTotal(res.total);
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Failed to load assessments");
    } finally {
      setLoading(false);
    }
  }, [filter, page]);

  useEffect(() => {
    fetchAssessments();
  }, [fetchAssessments]);

  const totalPages = Math.ceil(total / pageSize);

  const viewDetail = async (id: string) => {
    setDetailLoading(true);
    try {
      const res = await adminApi.getAssessmentDetail(id);
      setDetail(res);
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const pressureBadge = (level: string | null) => {
    if (!level) return <span className="text-xs text-gray-600">—</span>;
    const colors: Record<string, string> = {
      low: "bg-green-500/15 text-green-400 border-green-500/20",
      moderate: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20",
      high: "bg-red-500/15 text-red-400 border-red-500/20",
    };
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${colors[level] || "bg-gray-700 text-gray-400"}`}>
        {level === "high" && "⚠️ "}{level}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Assessments</h1>
          <p className="text-sm text-gray-500 mt-1">{total} completed assessments</p>
        </div>

        {/* Filter */}
        <select
          value={filter}
          onChange={(e) => { setFilter(e.target.value); setPage(1); }}
          className="px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-teal-500"
        >
          {PRESSURE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt ? `${opt.charAt(0).toUpperCase() + opt.slice(1)} Pressure` : "All Levels"}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <Loader text="Loading assessments..." />
      ) : (
        <>
          <div className="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">User</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">Date</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Score</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Normalized</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Pressure</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50">
                  {assessments.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-gray-600">
                        No assessments found
                      </td>
                    </tr>
                  ) : (
                    assessments.map((a) => (
                      <tr key={a.id} className="hover:bg-gray-800/50 transition-colors">
                        <td className="px-4 py-3 text-gray-200 font-medium">{a.user_name}</td>
                        <td className="px-4 py-3 text-gray-400 hidden md:table-cell">
                          {a.completed_at?.slice(0, 10)}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-300">
                          {a.total_score ?? "—"}
                        </td>
                        <td className="px-4 py-3 text-center text-gray-300">
                          {a.normalized_score != null ? Number(a.normalized_score).toFixed(1) : "—"}
                        </td>
                        <td className="px-4 py-3 text-center">{pressureBadge(a.pressure_level)}</td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => viewDetail(a.id)}
                            className="text-xs text-teal-400 hover:text-teal-300 font-medium"
                          >
                            Details
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-600">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-xs bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-xs bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Detail Modal */}
      {(detail || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6">
            {detailLoading ? (
              <Loader text="Loading assessment..." />
            ) : detail ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">Assessment Detail</h3>
                  <button
                    onClick={() => setDetail(null)}
                    className="text-gray-500 hover:text-gray-300 text-lg"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-xs text-gray-600">Score</p>
                    <p className="text-sm text-gray-300">{detail.assessment?.total_score ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Normalized</p>
                    <p className="text-sm text-gray-300">{detail.assessment?.normalized_score ?? "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Pressure Level</p>
                    {pressureBadge(detail.assessment?.pressure_level)}
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Completed</p>
                    <p className="text-sm text-gray-300">{detail.assessment?.completed_at?.slice(0, 10) ?? "—"}</p>
                  </div>
                </div>

                {detail.answers?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">
                      Answers ({detail.answers.length})
                    </h4>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {detail.answers.map((ans: any, i: number) => (
                        <div key={i} className="flex justify-between p-2 bg-gray-800 rounded text-xs">
                          <span className="text-gray-400">Q{ans.question_id}</span>
                          <span className="text-gray-300">Score: {ans.final_score}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {detail.text_answers?.length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-400 mb-2">
                      Text Responses ({detail.text_answers.length})
                    </h4>
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {detail.text_answers.map((ta: any, i: number) => (
                        <div key={i} className="p-2 bg-gray-800 rounded text-xs">
                          <span className="text-gray-500">Q{ta.question_id}: </span>
                          <span className="text-gray-300">{ta.answer_text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
