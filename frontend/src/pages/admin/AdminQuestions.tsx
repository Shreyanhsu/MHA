import { useEffect, useState } from "react";
import { adminApi } from "@/services/admin.service";
import type { AdminQuestion } from "@/services/admin.service";
import { Loader } from "@/components/Common/Loader";

const CATEGORIES = [
  "mental_health",
  "academic_pressure",
  "academic_performance",
  "mental_health_reaction",
  "social_support",
  "lifestyle",
  "protective_factors",
  "behavioral",
  "open_ended",
];

const QUESTION_TYPES = ["likert", "open_text"];

const EMPTY_FORM = {
  question_text: "",
  category: CATEGORIES[0],
  question_type: QUESTION_TYPES[0],
  max_score: 5,
  is_reverse_scored: false,
};

export default function AdminQuestions() {
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [filterCat, setFilterCat] = useState("");

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getQuestions();
      setQuestions(res.questions);
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Failed to load questions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, []);

  const openCreate = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(true);
  };

  const openEdit = (q: AdminQuestion) => {
    setForm({
      question_text: q.question_text,
      category: q.category,
      question_type: q.question_type,
      max_score: q.max_score,
      is_reverse_scored: q.is_reverse_scored,
    });
    setEditingId(q.id);
    setShowForm(true);
  };

  const handleSave = async () => {
    if (!form.question_text.trim()) return;
    setSaving(true);
    try {
      if (editingId != null) {
        await adminApi.updateQuestion(editingId, form);
      } else {
        await adminApi.createQuestion(form);
      }
      setShowForm(false);
      setEditingId(null);
      await fetchQuestions();
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Failed to save question");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Deactivate this question?")) return;
    try {
      await adminApi.deleteQuestion(id);
      await fetchQuestions();
    } catch (e: any) {
      alert(e?.response?.data?.detail || "Failed to delete question");
    }
  };

  const filtered = filterCat
    ? questions.filter((q) => q.category === filterCat)
    : questions;

  const categoryBadge = (cat: string) => {
    const colors: Record<string, string> = {
      mental_health: "bg-purple-500/15 text-purple-400",
      academic_pressure: "bg-red-500/15 text-red-400",
      academic_performance: "bg-orange-500/15 text-orange-400",
      mental_health_reaction: "bg-pink-500/15 text-pink-400",
      social_support: "bg-blue-500/15 text-blue-400",
      lifestyle: "bg-green-500/15 text-green-400",
      protective_factors: "bg-teal-500/15 text-teal-400",
      behavioral: "bg-indigo-500/15 text-indigo-400",
      open_ended: "bg-cyan-500/15 text-cyan-400",
    };
    return (
      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${colors[cat] || "bg-gray-700 text-gray-400"}`}>
        {cat.replace(/_/g, " ")}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Questions</h1>
          <p className="text-sm text-gray-500 mt-1">{questions.length} total questions</p>
        </div>
        <div className="flex gap-2">
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-teal-500"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
            ))}
          </select>
          <button
            onClick={openCreate}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            + Add Question
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <Loader text="Loading questions..." />
      ) : (
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="rounded-xl bg-gray-900 border border-gray-800 p-12 text-center text-gray-600 text-sm">
              No questions found
            </div>
          ) : (
            filtered.map((q) => (
              <div
                key={q.id}
                className={`rounded-xl bg-gray-900 border p-4 transition-all ${
                  q.is_active ? "border-gray-800" : "border-gray-800/50 opacity-50"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs text-gray-600 font-mono">#{q.id}</span>
                      {categoryBadge(q.category)}
                      <span className="text-xs text-gray-600">{q.question_type}</span>
                      {q.is_reverse_scored && (
                        <span className="text-xs bg-yellow-500/15 text-yellow-400 px-1.5 py-0.5 rounded">
                          reverse
                        </span>
                      )}
                      {!q.is_active && (
                        <span className="text-xs bg-red-500/15 text-red-400 px-1.5 py-0.5 rounded">
                          inactive
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-200">{q.question_text}</p>
                    {q.options.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {q.options.map((o) => (
                          <span key={o.id} className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded">
                            {o.option_value}: {o.option_text}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => openEdit(q)}
                      className="px-3 py-1.5 text-xs bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-teal-400 hover:border-teal-500/30 transition-colors"
                    >
                      Edit
                    </button>
                    {q.is_active && (
                      <button
                        onClick={() => handleDelete(q.id)}
                        className="px-3 py-1.5 text-xs bg-gray-800 border border-gray-700 rounded-lg text-gray-400 hover:text-red-400 hover:border-red-500/30 transition-colors"
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                {editingId != null ? "Edit Question" : "New Question"}
              </h3>
              <button
                onClick={() => setShowForm(false)}
                className="text-gray-500 hover:text-gray-300 text-lg"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Question Text</label>
                <textarea
                  value={form.question_text}
                  onChange={(e) => setForm({ ...form, question_text: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 placeholder-gray-600 focus:outline-none focus:border-teal-500 resize-none"
                  placeholder="Enter question text..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-teal-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-gray-500 mb-1">Type</label>
                  <select
                    value={form.question_type}
                    onChange={(e) => setForm({ ...form, question_type: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-teal-500"
                  >
                    {QUESTION_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Max Score</label>
                  <input
                    type="number"
                    value={form.max_score}
                    onChange={(e) => setForm({ ...form, max_score: Number(e.target.value) })}
                    min={1}
                    max={10}
                    className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="flex items-end pb-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_reverse_scored}
                      onChange={(e) => setForm({ ...form, is_reverse_scored: e.target.checked })}
                      className="w-4 h-4 rounded border-gray-600 text-teal-500 focus:ring-teal-500 bg-gray-800"
                    />
                    <span className="text-xs text-gray-400">Reverse Scored</span>
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !form.question_text.trim()}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {saving ? "Saving..." : editingId != null ? "Update" : "Create"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
