import { test, expect } from "../fixtures";
import { generateStudentBatch } from "../utils/studentGenerator";
import { SignupPage } from "../pages/SignupPage";
import { ConsoleLogCollector } from "../utils/consoleCollector";
import { NetworkLogCollector } from "../utils/networkCollector";
import { performSignupAttempt } from "./helpers/performSignup";
import {
  buildSignupSuiteReport,
  writeSignupReports,
} from "./helpers/reportGenerator";
import { attachJsonArtifact } from "../utils/artifacts";
import type { SignupAttemptResult } from "../config/types";

/**
 * Classroom-lite concurrency: 5 isolated browser contexts signup together.
 * Do not increase beyond 5 in this stage.
 *
 * Tracing/video: rely on Playwright config (retain-on-failure) for the test
 * plus per-context recordVideo. Do not call context.tracing.start manually —
 * it conflicts with Playwright's automatic tracing.
 */
test.describe("Signup — concurrent (5 students)", () => {
  test.describe.configure({ mode: "serial" });

  test.skip(
    ({ browserName }) => browserName !== "chromium",
    "Concurrent signup suite runs on Chromium only"
  );

  test("signup.concurrent5 — five isolated students signup in the same window", async ({
    browser,
    env,
  }, testInfo) => {
    test.setTimeout(Math.max(env.testTimeoutMs * 2, 180_000));

    const students = generateStudentBatch(5);

    const sessions = await Promise.all(
      students.map(async (student, index) => {
        const context = await browser.newContext({
          baseURL: env.baseUrl,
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

    // Warm-up: open signup + fill forms before the burst
    await Promise.all(
      sessions.map(async (s) => {
        const signupPage = new SignupPage(s.page);
        await signupPage.open();
        await signupPage.fillStudentDetails(s.student);
      })
    );

    // Simultaneous submit window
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

    // Close contexts (videos finalize on close)
    await Promise.all(
      sessions.map(async (s, i) => {
        if (!results[i]?.passed) {
          results[i].videoHint = "tests/artifacts/videos";
          results[i].traceHint =
            testInfo.outputDir || "tests/artifacts (playwright retain-on-failure)";
        }
        await s.context.close().catch(() => undefined);
      })
    );

    const report = buildSignupSuiteReport({
      suite: "signup.concurrent5",
      environment: env.name,
      baseUrl: env.baseUrl,
      apiUrl: env.apiUrl,
      results,
    });
    const paths = writeSignupReports(report);
    await attachJsonArtifact(testInfo, "Signup_Test_Report", report);
    testInfo.annotations.push({
      type: "report",
      description: `${paths.jsonPath} | ${paths.mdPath}`,
    });

    // eslint-disable-next-line no-console
    console.log(
      `[signup.concurrent5] success=${report.successful} failed=${report.failed} avgMs=${report.averageDurationMs}`
    );
    // eslint-disable-next-line no-console
    console.log(
      `[signup.concurrent5] reports: ${paths.jsonPath}, ${paths.mdPath}`
    );

    const failures = results.filter((r) => !r.passed);
    expect(
      failures,
      failures
        .map(
          (f) =>
            `#${f.studentNumber} ${f.email} status=${f.httpStatus} class=${f.failureClass} reason=${f.failureReason}`
        )
        .join("\n")
    ).toHaveLength(0);
  });
});
