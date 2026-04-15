import { useEffect, useState, useCallback } from "react";
import { adminApi } from "@/services/admin.service";
import type { AdminUser } from "@/services/admin.service";
import { Loader } from "@/components/Common/Loader";

export default function AdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const pageSize = 20;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.getUsers({ search: search || undefined, page, page_size: pageSize });
      setUsers(res.users);
      setTotal(res.total);
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleSearch = () => {
    setPage(1);
    setSearch(searchInput);
  };

  const totalPages = Math.ceil(total / pageSize);

  const viewUser = async (userId: string) => {
    setDetailLoading(true);
    try {
      const detail = await adminApi.getUserDetail(userId);
      setSelectedUser(detail);
    } catch {
      setSelectedUser(null);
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
          <h1 className="text-2xl font-bold text-white">Users</h1>
          <p className="text-sm text-gray-500 mt-1">{total} total users</p>
        </div>

        {/* Search */}
        <div className="flex gap-2">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            placeholder="Search by name..."
            className="px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-teal-500 w-64"
          />
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            Search
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <Loader text="Loading users..." />
      ) : (
        <>
          {/* Table */}
          <div className="rounded-xl bg-gray-900 border border-gray-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-800">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden md:table-cell">College</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Assessments</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Latest Score</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/50">
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center text-gray-600">
                        No users found
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-800/50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs font-medium text-gray-300">
                              {u.full_name?.charAt(0)?.toUpperCase() || "?"}
                            </div>
                            <span className="text-gray-200 font-medium">{u.full_name || "Unknown"}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-gray-400">{u.email}</td>
                        <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{u.college_name || "—"}</td>
                        <td className="px-4 py-3 text-center text-gray-300">{u.total_assessments}</td>
                        <td className="px-4 py-3 text-center text-gray-300">
                          {u.latest_score != null ? u.latest_score.toFixed(1) : "—"}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {pressureBadge(u.latest_pressure_level)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <button
                            onClick={() => viewUser(u.id)}
                            className="text-xs text-teal-400 hover:text-teal-300 font-medium"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-600">
                Page {page} of {totalPages}
              </p>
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

      {/* User Detail Modal */}
      {(selectedUser || detailLoading) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-lg max-h-[80vh] overflow-y-auto p-6">
            {detailLoading ? (
              <Loader text="Loading user details..." />
            ) : selectedUser ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-white">
                    {selectedUser.profile?.full_name || "User Detail"}
                  </h3>
                  <button
                    onClick={() => setSelectedUser(null)}
                    className="text-gray-500 hover:text-gray-300 text-lg"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <Detail label="Email" value={selectedUser.profile?.email} />
                  <Detail label="College" value={selectedUser.profile?.college_name} />
                  <Detail label="Course" value={selectedUser.profile?.course_name} />
                  <Detail label="Year" value={selectedUser.profile?.course_year} />
                  <Detail label="Joined" value={selectedUser.profile?.created_at?.slice(0, 10)} />
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-gray-400 mb-2">
                    Assessments ({selectedUser.assessments?.length || 0})
                  </h4>
                  {selectedUser.assessments?.length > 0 ? (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {selectedUser.assessments.map((a: any) => (
                        <div
                          key={a.id}
                          className="flex items-center justify-between p-3 bg-gray-800 rounded-lg text-xs"
                        >
                          <span className="text-gray-400">{a.completed_at?.slice(0, 10)}</span>
                          <span className="text-gray-200 font-medium">
                            Score: {a.normalized_score?.toFixed(1) ?? "—"}
                          </span>
                          {pressureBadge(a.pressure_level)}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-600">No completed assessments</p>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: any }) {
  return (
    <div>
      <p className="text-xs text-gray-600">{label}</p>
      <p className="text-sm text-gray-300">{value || "—"}</p>
    </div>
  );
}
