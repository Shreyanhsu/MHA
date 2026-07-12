import fs from "fs";
import path from "path";
import type { SignupAttemptResult, SignupSuiteReport } from "../../config/types";
import { nowIso } from "../../utils/timestamp";

const REPORT_DIR = path.join("tests", "reports");

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

function average(nums: number[]): number {
  if (nums.length === 0) return 0;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

export function buildSignupSuiteReport(params: {
  suite: string;
  environment: string;
  baseUrl: string;
  apiUrl: string;
  results: SignupAttemptResult[];
}): SignupSuiteReport {
  const { results } = params;
  const durations = results.map((r) => r.durationMs);
  const successful = results.filter((r) => r.passed).length;
  const failed = results.length - successful;

  const failureBreakdown: Record<string, number> = {};
  for (const r of results) {
    if (!r.passed) {
      const key = r.failureClass ?? "UNKNOWN";
      failureBreakdown[key] = (failureBreakdown[key] ?? 0) + 1;
    }
  }

  return {
    generatedAt: nowIso(),
    suite: params.suite,
    environment: params.environment,
    baseUrl: params.baseUrl,
    apiUrl: params.apiUrl,
    totalStudents: results.length,
    successful,
    failed,
    averageDurationMs: average(durations),
    fastestSignupMs: durations.length ? Math.min(...durations) : null,
    slowestSignupMs: durations.length ? Math.max(...durations) : null,
    failureBreakdown,
    requestIds: results
      .map((r) => r.requestId)
      .filter((id): id is string => !!id),
    results,
  };
}

export function writeSignupReports(report: SignupSuiteReport): {
  jsonPath: string;
  mdPath: string;
} {
  ensureDir(REPORT_DIR);
  const jsonPath = path.join(REPORT_DIR, "Signup_Test_Report.json");
  const mdPath = path.join(REPORT_DIR, "Signup_Test_Report.md");

  // Do not persist passwords
  const safe = {
    ...report,
    results: report.results.map((r) => ({
      ...r,
      // strip bulky logs from markdown twin; keep in JSON
    })),
  };

  fs.writeFileSync(jsonPath, JSON.stringify(safe, null, 2), "utf-8");
  fs.writeFileSync(mdPath, renderMarkdown(report), "utf-8");

  return { jsonPath, mdPath };
}

function renderMarkdown(report: SignupSuiteReport): string {
  const lines: string[] = [
    `# Signup Test Report`,
    ``,
    `- **Generated:** ${report.generatedAt}`,
    `- **Suite:** ${report.suite}`,
    `- **Environment:** ${report.environment}`,
    `- **BASE_URL:** ${report.baseUrl}`,
    `- **API_URL:** ${report.apiUrl}`,
    ``,
    `## Summary`,
    ``,
    `| Metric | Value |`,
    `|---|---|`,
    `| Total Students | ${report.totalStudents} |`,
    `| Successful | ${report.successful} |`,
    `| Failed | ${report.failed} |`,
    `| Average Duration (ms) | ${report.averageDurationMs} |`,
    `| Fastest Signup (ms) | ${report.fastestSignupMs ?? "n/a"} |`,
    `| Slowest Signup (ms) | ${report.slowestSignupMs ?? "n/a"} |`,
    ``,
    `## Failure Breakdown`,
    ``,
  ];

  const keys = Object.keys(report.failureBreakdown);
  if (keys.length === 0) {
    lines.push(`_No failures._`, ``);
  } else {
    lines.push(`| Class | Count |`, `|---|---|`);
    for (const key of keys.sort()) {
      lines.push(`| ${key} | ${report.failureBreakdown[key]} |`);
    }
    lines.push(``);
  }

  lines.push(`## Request IDs`, ``);
  if (report.requestIds.length === 0) {
    lines.push(`_None captured._`, ``);
  } else {
    for (const id of report.requestIds) {
      lines.push(`- \`${id}\``);
    }
    lines.push(``);
  }

  lines.push(`## Per-Student Results`, ``);
  lines.push(
    `| # | Email | Username | Status | Request ID | Duration (ms) | Pass | Class | Reason |`
  );
  lines.push(`|---|---|---|---|---|---|---|---|---|`);

  for (const r of report.results) {
    lines.push(
      `| ${r.studentNumber} | ${r.email} | ${r.username} | ${r.httpStatus ?? "n/a"} | ${r.requestId ?? "n/a"} | ${r.durationMs} | ${r.passed ? "PASS" : "FAIL"} | ${r.failureClass ?? "-"} | ${(r.failureReason ?? "-").replace(/\|/g, "/")} |`
    );
  }

  lines.push(``);
  return lines.join("\n");
}
