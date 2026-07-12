import fs from "fs";
import path from "path";
import type { ConcurrentWaveResult } from "./runConcurrentWave";
import { nowIso } from "../../utils/timestamp";

export interface ConcurrencyThresholdReport {
  generatedAt: string;
  environment: string;
  baseUrl: string;
  apiUrl: string;
  startConcurrency: number;
  step: number;
  maxConcurrency: number;
  avgDurationThresholdMs: number;
  maximumSuccessfulConcurrency: number | null;
  firstFailingConcurrency: number | null;
  stopReason: string | null;
  likelyCause:
    | "Application"
    | "Supabase"
    | "Render"
    | "Network"
    | "Unknown"
    | "None";
  waves: ConcurrentWaveResult[];
  failedRequestIds: string[];
}

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

function inferLikelyCause(wave: ConcurrentWaveResult | null): ConcurrencyThresholdReport["likelyCause"] {
  if (!wave || !wave.stopReason) return "None";

  if (wave.stopReason.startsWith("AVERAGE_DURATION")) {
    return "Render"; // latency under load often backend/infra
  }

  const classes = wave.results
    .filter((r) => !r.passed)
    .map((r) => r.failureClass);

  const counts: Record<string, number> = {};
  for (const c of classes) {
    const key = c ?? "UNKNOWN";
    counts[key] = (counts[key] ?? 0) + 1;
  }

  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0];

  if (top === "AUTH_FAILED") return "Supabase";
  if (top === "PROFILE_FAILED") return "Application";
  if (top === "NETWORK_ERROR") return "Network";
  if (top === "TIMEOUT") return "Render";
  if (top === "HTTP_ERROR") return "Application";
  return "Unknown";
}

export function buildThresholdReport(params: {
  environment: string;
  baseUrl: string;
  apiUrl: string;
  startConcurrency: number;
  step: number;
  maxConcurrency: number;
  avgDurationThresholdMs: number;
  waves: ConcurrentWaveResult[];
}): ConcurrencyThresholdReport {
  const failingWave = params.waves.find((w) => !!w.stopReason) ?? null;
  const successfulWaves = params.waves.filter((w) => !w.stopReason);

  const failedRequestIds = (failingWave?.results ?? [])
    .filter((r) => !r.passed)
    .map((r) => r.requestId)
    .filter((id): id is string => !!id);

  const reachedMaxWithoutFailure =
    !failingWave &&
    params.waves.length > 0 &&
    Math.max(...params.waves.map((w) => w.concurrency)) >= params.maxConcurrency;

  const stopReason = failingWave?.stopReason
    ? failingWave.stopReason
    : reachedMaxWithoutFailure
      ? "MAX_CONCURRENCY_REACHED"
      : null;

  return {
    generatedAt: nowIso(),
    environment: params.environment,
    baseUrl: params.baseUrl,
    apiUrl: params.apiUrl,
    startConcurrency: params.startConcurrency,
    step: params.step,
    maxConcurrency: params.maxConcurrency,
    avgDurationThresholdMs: params.avgDurationThresholdMs,
    maximumSuccessfulConcurrency: successfulWaves.length
      ? Math.max(...successfulWaves.map((w) => w.concurrency))
      : null,
    firstFailingConcurrency: failingWave?.concurrency ?? null,
    stopReason,
    likelyCause:
      stopReason === "MAX_CONCURRENCY_REACHED"
        ? "None"
        : inferLikelyCause(failingWave),
    waves: params.waves,
    failedRequestIds,
  };
}

export function writeConcurrencyThresholdReport(
  report: ConcurrencyThresholdReport
): { mdPath: string; jsonPath: string } {
  return writeNamedThresholdReport(
    report,
    "Concurrency_Threshold_Report",
    "Concurrency Threshold Report"
  );
}

/** Capacity probe (latency ignored) — required filenames for this stage. */
export function writeCapacityThresholdReport(
  report: ConcurrencyThresholdReport
): { mdPath: string; jsonPath: string } {
  return writeNamedThresholdReport(
    report,
    "Capacity_Threshold_Report",
    "Capacity Threshold Report"
  );
}

function writeNamedThresholdReport(
  report: ConcurrencyThresholdReport,
  basename: string,
  title: string
): { mdPath: string; jsonPath: string } {
  const dir = path.join("tests", "reports");
  ensureDir(dir);
  const mdPath = path.join(dir, `${basename}.md`);
  const jsonPath = path.join(dir, `${basename}.json`);
  const md = renderMarkdown(report, title);

  fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), "utf-8");
  fs.writeFileSync(mdPath, md, "utf-8");
  fs.writeFileSync(path.join(`${basename}.md`), md, "utf-8");
  fs.writeFileSync(path.join(`${basename}.json`), JSON.stringify(report, null, 2), "utf-8");

  return { mdPath, jsonPath };
}

function renderMarkdown(
  report: ConcurrencyThresholdReport,
  title = "Concurrency Threshold Report"
): string {
  const lines: string[] = [
    `# ${title}`,
    ``,
    `- **Generated:** ${report.generatedAt}`,
    `- **Environment:** ${report.environment}`,
    `- **BASE_URL:** ${report.baseUrl}`,
    `- **API_URL:** ${report.apiUrl}`,
    `- **Start / Step / Max:** ${report.startConcurrency} / ${report.step} / ${report.maxConcurrency}`,
    `- **Avg duration stop:** ${report.avgDurationThresholdMs > 0 ? `${report.avgDurationThresholdMs} ms` : "disabled"}`,
    ``,
    `## Threshold Summary`,
    ``,
    `| Metric | Value |`,
    `|---|---|`,
    `| Maximum successful concurrency | ${report.maximumSuccessfulConcurrency ?? "n/a"} |`,
    `| First failing concurrency | ${report.firstFailingConcurrency ?? "n/a (no failure)"} |`,
    `| Stop reason | ${report.stopReason ?? "n/a"} |`,
    `| Likely cause | ${report.likelyCause} |`,
    ``,
    `## Waves`,
    ``,
  ];

  for (const w of report.waves) {
    lines.push(`### Concurrency ${w.concurrency}`, ``);
    lines.push(`| Metric | Value |`);
    lines.push(`|---|---|`);
    lines.push(`| Successful users | ${w.successful} |`);
    lines.push(`| Failed users | ${w.failed} |`);
    lines.push(`| Success rate | ${w.successRate.toFixed(1)}% |`);
    lines.push(`| Average duration (ms) | ${w.averageDurationMs} |`);
    lines.push(`| Median duration (ms) | ${w.medianDurationMs} |`);
    lines.push(`| P95 duration (ms) | ${w.p95DurationMs} |`);
    lines.push(`| Fastest (ms) | ${w.fastestMs ?? "n/a"} |`);
    lines.push(`| Slowest (ms) | ${w.slowestMs ?? "n/a"} |`);
    lines.push(`| Stop reason | ${w.stopReason ?? "none (passed)"} |`);
    lines.push(``);

    // Failure classification
    const classCounts: Record<string, number> = {};
    for (const r of w.results.filter((x) => !x.passed)) {
      const k = r.failureClass ?? "UNKNOWN";
      classCounts[k] = (classCounts[k] ?? 0) + 1;
    }
    lines.push(`#### Failure Classification`, ``);
    if (Object.keys(classCounts).length === 0) {
      lines.push(`_No failures._`, ``);
    } else {
      lines.push(`| Class | Count |`, `|---|---|`);
      for (const [k, v] of Object.entries(classCounts).sort()) {
        lines.push(`| ${k} | ${v} |`);
      }
      lines.push(``);
    }

    lines.push(`#### Per-user results`, ``);
    lines.push(
      `| # | Email | Username | HTTP | Request ID | Duration | Pass | Class | Reason | Screenshot | Trace | Video |`
    );
    lines.push(`|---|---|---|---|---|---|---|---|---|---|---|---|`);
    for (const r of w.results) {
      lines.push(
        `| ${r.studentNumber} | ${r.email} | ${r.username} | ${r.httpStatus ?? "n/a"} | ${r.requestId ?? "n/a"} | ${r.durationMs} | ${r.passed ? "PASS" : "FAIL"} | ${r.failureClass ?? "-"} | ${(r.failureReason ?? "-").replace(/\|/g, "/")} | ${r.screenshotPath ?? "-"} | ${r.traceHint ?? "-"} | ${r.videoHint ?? "-"} |`
      );
    }
    lines.push(``);

    lines.push(`#### HTTP statuses`, ``);
    const statuses = Array.from(
      new Set(w.results.map((r) => String(r.httpStatus ?? "null")))
    );
    lines.push(statuses.map((s) => `- \`${s}\``).join("\n"), ``);

    lines.push(`#### Request IDs`, ``);
    for (const r of w.results) {
      lines.push(`- #${r.studentNumber}: \`${r.requestId ?? "n/a"}\``);
    }
    lines.push(``);

    // Compact console / network for failures only (full data in JSON)
    const failures = w.results.filter((r) => !r.passed);
    if (failures.length) {
      lines.push(`#### Failed user console excerpts`, ``);
      for (const f of failures) {
        lines.push(`**#${f.studentNumber} ${f.email}**`, ``);
        const signupLogs = f.consoleLogs
          .filter((c) => c.text.includes("[MHA_SIGNUP]"))
          .slice(-5);
        if (signupLogs.length === 0) {
          lines.push(`_No [MHA_SIGNUP] console events._`, ``);
        } else {
          for (const c of signupLogs) {
            lines.push(`- \`${c.text.slice(0, 300)}\``);
          }
          lines.push(``);
        }
      }

      lines.push(`#### Failed user network excerpts`, ``);
      for (const f of failures) {
        lines.push(`**#${f.studentNumber}**`, ``);
        const api = f.networkLogs.filter((n) =>
          n.url.includes("/auth/signup")
        );
        for (const n of api) {
          lines.push(
            `- ${n.method} ${n.url} status=${n.status ?? "n/a"} failure=${n.failure ?? "-"}`
          );
        }
        lines.push(``);
      }
    }
  }

  lines.push(`## Failed Request IDs (stopping wave)`, ``);
  if (report.failedRequestIds.length === 0) {
    lines.push(`_None._`, ``);
  } else {
    for (const id of report.failedRequestIds) {
      lines.push(`- \`${id}\``);
    }
    lines.push(``);
  }

  lines.push(`## Root Cause Grouping (stopping wave)`, ``);
  const stopWave = report.waves.find((w) => !!w.stopReason);
  if (!stopWave || stopWave.failed === 0) {
    if (stopWave?.stopReason?.startsWith("AVERAGE_DURATION")) {
      lines.push(
        `No hard signup failures; stopped because **average duration** exceeded threshold (${report.avgDurationThresholdMs} ms).`,
        ``
      );
    } else {
      lines.push(`_No failure grouping (suite completed without a failing wave)._`, ``);
    }
  } else {
    const groups: Record<string, string[]> = {
      AUTH_FAILED: [],
      PROFILE_FAILED: [],
      HTTP_ERROR: [],
      NETWORK_ERROR: [],
      TIMEOUT: [],
      UNKNOWN: [],
    };
    for (const r of stopWave.results.filter((x) => !x.passed)) {
      const key = (r.failureClass ?? "UNKNOWN") as keyof typeof groups;
      if (!groups[key]) groups.UNKNOWN.push(r.email);
      else groups[key].push(`${r.email} (${r.requestId ?? "no-rid"})`);
    }
    for (const [k, emails] of Object.entries(groups)) {
      lines.push(`### ${k}`, ``);
      if (emails.length === 0) lines.push(`_None._`, ``);
      else {
        for (const e of emails) lines.push(`- ${e}`);
        lines.push(``);
      }
    }
  }

  lines.push(
    `## Recommendation`,
    ``,
    `Likely cause label: **${report.likelyCause}**.`,
    ``,
    `Full machine-readable evidence (including complete console/network logs): \`tests/reports/Concurrency_Threshold_Report.json\`.`,
    ``
  );

  return lines.join("\n");
}
