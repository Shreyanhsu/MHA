import { Browser, TestInfo } from "@playwright/test";
import { generateStudentBatch } from "../../utils/studentGenerator";
import { SignupPage } from "../../pages/SignupPage";
import { ConsoleLogCollector } from "../../utils/consoleCollector";
import { NetworkLogCollector } from "../../utils/networkCollector";
import { performSignupAttempt } from "./performSignup";
import type { SignupAttemptResult } from "../../config/types";

export interface ConcurrentWaveResult {
  concurrency: number;
  results: SignupAttemptResult[];
  successful: number;
  failed: number;
  successRate: number;
  averageDurationMs: number;
  medianDurationMs: number;
  p95DurationMs: number;
  fastestMs: number | null;
  slowestMs: number | null;
  stopReason: string | null;
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return sorted[idx];
}

function median(sorted: number[]): number {
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return sorted[mid];
}

export function summarizeWave(
  concurrency: number,
  results: SignupAttemptResult[],
  avgDurationThresholdMs: number
): ConcurrentWaveResult {
  const durations = results.map((r) => r.durationMs).sort((a, b) => a - b);
  const successful = results.filter((r) => r.passed).length;
  const failed = results.length - successful;
  const successRate = results.length
    ? (successful / results.length) * 100
    : 0;
  const averageDurationMs = results.length
    ? Math.round(
        results.reduce((a, r) => a + r.durationMs, 0) / results.length
      )
    : 0;

  let stopReason: string | null = null;
  if (failed > 0) {
    const unable = results.some((r) =>
      (r.failureReason ?? "").includes("Unable to create account")
    );
    stopReason = unable
      ? "UNABLE_TO_CREATE_ACCOUNT"
      : "ONE_OR_MORE_SIGNUPS_FAILED";
  } else if (results.some((r) => r.httpStatus !== 201))
    stopReason = "HTTP_STATUS_NOT_201";
  else if (
    results.some(
      (r) =>
        r.failureClass === "TIMEOUT" ||
        (r.failureReason ?? "").toLowerCase().includes("timeout")
    )
  )
    stopReason = "TIMEOUT";
  else if (results.some((r) => r.failureClass === "NETWORK_ERROR"))
    stopReason = "NETWORK_ERROR";
  else if (
    avgDurationThresholdMs > 0 &&
    averageDurationMs > avgDurationThresholdMs
  )
    stopReason = `AVERAGE_DURATION_EXCEEDED_${avgDurationThresholdMs}MS`;
  else if (successRate < 100) stopReason = "SUCCESS_RATE_BELOW_100";

  return {
    concurrency,
    results,
    successful,
    failed,
    successRate,
    averageDurationMs,
    medianDurationMs: median(durations),
    p95DurationMs: percentile(durations, 95),
    fastestMs: durations.length ? durations[0] : null,
    slowestMs: durations.length ? durations[durations.length - 1] : null,
    stopReason,
  };
}

/**
 * Runs one concurrency wave: N isolated browsers, warm fill, simultaneous submit.
 */
export async function runConcurrentWave(params: {
  browser: Browser;
  baseUrl: string;
  concurrency: number;
  avgDurationThresholdMs: number;
  testInfo?: TestInfo;
}): Promise<ConcurrentWaveResult> {
  const { browser, baseUrl, concurrency, avgDurationThresholdMs, testInfo } =
    params;

  const students = generateStudentBatch(concurrency);

  const sessions = await Promise.all(
    students.map(async (student, index) => {
      const context = await browser.newContext({
        baseURL: baseUrl,
        ignoreHTTPSErrors: true,
        recordVideo: { dir: "tests/artifacts/videos" },
      });
      const page = await context.newPage();
      const consoleLogs = new ConsoleLogCollector(page);
      const networkLogs = new NetworkLogCollector(page);
      consoleLogs.start();
      networkLogs.start();
      return {
        studentNumber: index + 1,
        student,
        context,
        page,
        consoleLogs,
        networkLogs,
      };
    })
  );

  try {
    await Promise.all(
      sessions.map(async (s) => {
        const signupPage = new SignupPage(s.page);
        await signupPage.open();
        await signupPage.fillStudentDetails(s.student);
      })
    );

    const results: SignupAttemptResult[] = await Promise.all(
      sessions.map((s) =>
        performSignupAttempt({
          studentNumber: s.studentNumber,
          student: s.student,
          page: s.page,
          consoleLogs: s.consoleLogs,
          networkLogs: s.networkLogs,
          submitOnly: true,
          captureScreenshotOnFailure: true,
        })
      )
    );

    for (let i = 0; i < results.length; i++) {
      if (!results[i].passed) {
        results[i].videoHint = "tests/artifacts/videos";
        results[i].traceHint =
          testInfo?.outputDir ||
          "tests/artifacts (playwright retain-on-failure)";
      }
    }

    return summarizeWave(concurrency, results, avgDurationThresholdMs);
  } finally {
    await Promise.all(
      sessions.map((s) => s.context.close().catch(() => undefined))
    );
  }
}
