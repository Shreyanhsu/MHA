import { useState } from "react";
import { adminApi } from "@/services/admin.service";

export default function AdminReports() {
  const [exporting, setExporting] = useState<string | null>(null);

  const exportUsersCSV = async () => {
    setExporting("users");
    try {
      const res = await adminApi.getUsers({ page: 1, page_size: 100 });
      const rows = res.users.map((u) => ({
        Name: u.full_name,
        Email: u.email,
        College: u.college_name || "",
        Course: u.course_name || "",
        Year: u.course_year ?? "",
        Assessments: u.total_assessments,
        "Latest Score": u.latest_score ?? "",
        "Pressure Level": u.latest_pressure_level || "",
        Joined: u.created_at?.slice(0, 10) || "",
      }));
      downloadCSV(rows, "mha_users_report.csv");
    } catch {
      alert("Failed to export users");
    } finally {
      setExporting(null);
    }
  };

  const exportAssessmentsCSV = async () => {
    setExporting("assessments");
    try {
      const res = await adminApi.getAssessments({ page: 1, page_size: 100 });
      const rows = res.assessments.map((a) => ({
        User: a.user_name,
        Date: a.completed_at?.slice(0, 10) || "",
        "Total Score": a.total_score ?? "",
        "Normalized Score": a.normalized_score ?? "",
        "Pressure Level": a.pressure_level || "",
      }));
      downloadCSV(rows, "mha_assessments_report.csv");
    } catch {
      alert("Failed to export assessments");
    } finally {
      setExporting(null);
    }
  };

  const exportHighRiskCSV = async () => {
    setExporting("risk");
    try {
      const res = await adminApi.getHighRiskUsers();
      const rows = res.high_risk_users.map((u) => ({
        Name: u.full_name,
        Email: u.email,
        Score: u.normalized_score ?? "",
        "Pressure Level": u.pressure_level,
        "Last Assessment": u.last_assessment_date?.slice(0, 10) || "",
      }));
      downloadCSV(rows, "mha_high_risk_report.csv");
    } catch {
      alert("Failed to export risk data");
    } finally {
      setExporting(null);
    }
  };

  const exportAnalyticsPDF = async () => {
    setExporting("pdf");
    try {
      const [stats, analytics] = await Promise.all([
        adminApi.getStats(),
        adminApi.getAnalytics(),
      ]);

      // Generate a printable HTML report
      const html = `
        <html>
        <head><title>MHA Analytics Report</title>
        <style>
          body { font-family: system-ui, sans-serif; padding: 40px; color: #1f2937; }
          h1 { color: #0d9488; margin-bottom: 8px; }
          h2 { color: #374151; margin-top: 32px; }
          .subtitle { color: #6b7280; font-size: 14px; margin-bottom: 32px; }
          .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin: 24px 0; }
          .stat { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; }
          .stat-value { font-size: 24px; font-weight: 700; color: #111827; }
          .stat-label { font-size: 12px; color: #6b7280; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin: 16px 0; }
          th, td { text-align: left; padding: 8px 12px; border-bottom: 1px solid #e5e7eb; font-size: 13px; }
          th { background: #f3f4f6; font-weight: 600; color: #374151; }
          .footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid #e5e7eb; color: #9ca3af; font-size: 11px; }
        </style></head>
        <body>
          <h1>MHA Platform Report</h1>
          <p class="subtitle">Generated on ${new Date().toLocaleDateString()}</p>
          
          <div class="stats">
            <div class="stat"><div class="stat-value">${stats.total_users}</div><div class="stat-label">Total Users</div></div>
            <div class="stat"><div class="stat-value">${stats.total_assessments}</div><div class="stat-label">Total Assessments</div></div>
            <div class="stat"><div class="stat-value">${stats.avg_score.toFixed(1)}</div><div class="stat-label">Avg Score</div></div>
            <div class="stat"><div class="stat-value">${stats.high_risk_users}</div><div class="stat-label">High Risk Users</div></div>
          </div>

          <h2>Assessments Over Time</h2>
          <table>
            <thead><tr><th>Month</th><th>Count</th><th>Avg Score</th></tr></thead>
            <tbody>${analytics.assessments_over_time.map((a) => `<tr><td>${a.month}</td><td>${a.count}</td><td>${a.avg_score}</td></tr>`).join("")}</tbody>
          </table>

          <h2>Category Scores</h2>
          <table>
            <thead><tr><th>Category</th><th>Avg Score</th><th>Responses</th></tr></thead>
            <tbody>${analytics.category_scores.map((c) => `<tr><td>${c.category.replace(/_/g, " ")}</td><td>${c.avg_score}</td><td>${c.count}</td></tr>`).join("")}</tbody>
          </table>

          <h2>Pressure Distribution</h2>
          <table>
            <thead><tr><th>Level</th><th>Count</th></tr></thead>
            <tbody>${analytics.pressure_distribution.map((p) => `<tr><td>${p.level}</td><td>${p.count}</td></tr>`).join("")}</tbody>
          </table>

          <div class="footer">Mental Health Assessment Platform - Confidential Report</div>
        </body></html>
      `;

      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.print();
      }
    } catch {
      alert("Failed to generate PDF report");
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Reports & Export</h1>
        <p className="text-sm text-gray-500 mt-1">Download platform data as CSV or PDF</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ReportCard
          icon="👥"
          title="Users Report"
          description="Export all user profiles with assessment counts and latest scores"
          format="CSV"
          loading={exporting === "users"}
          onClick={exportUsersCSV}
        />
        <ReportCard
          icon="📝"
          title="Assessments Report"
          description="Export all completed assessments with scores and pressure levels"
          format="CSV"
          loading={exporting === "assessments"}
          onClick={exportAssessmentsCSV}
        />
        <ReportCard
          icon="🚨"
          title="High Risk Report"
          description="Export all users flagged with high pressure levels"
          format="CSV"
          loading={exporting === "risk"}
          onClick={exportHighRiskCSV}
        />
        <ReportCard
          icon="📊"
          title="Analytics Report"
          description="Generate a printable PDF with platform stats, trends, and category scores"
          format="PDF"
          loading={exporting === "pdf"}
          onClick={exportAnalyticsPDF}
        />
      </div>
    </div>
  );
}

function ReportCard({
  icon, title, description, format, loading, onClick,
}: {
  icon: string;
  title: string;
  description: string;
  format: string;
  loading: boolean;
  onClick: () => void;
}) {
  return (
    <div className="rounded-xl bg-gray-900 border border-gray-800 p-6 flex flex-col justify-between hover:border-gray-700 transition-all">
      <div>
        <div className="flex items-center gap-3 mb-3">
          <span className="text-2xl">{icon}</span>
          <div>
            <h3 className="text-sm font-semibold text-white">{title}</h3>
            <span className="text-xs text-gray-600">{format}</span>
          </div>
        </div>
        <p className="text-xs text-gray-500 mb-4">{description}</p>
      </div>
      <button
        onClick={onClick}
        disabled={loading}
        className="w-full px-4 py-2.5 bg-gray-800 hover:bg-gray-750 border border-gray-700 hover:border-teal-500/30 text-sm font-medium text-gray-300 hover:text-teal-400 rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {loading ? "Exporting..." : `Download ${format}`}
      </button>
    </div>
  );
}

function downloadCSV(rows: Record<string, any>[], filename: string) {
  if (rows.length === 0) {
    alert("No data to export");
    return;
  }

  const headers = Object.keys(rows[0]);
  const csvContent = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((h) => {
          const val = String(row[h] ?? "").replace(/"/g, '""');
          return `"${val}"`;
        })
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
