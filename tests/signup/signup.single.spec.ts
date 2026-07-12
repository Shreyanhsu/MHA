import { test, expect } from "../fixtures";
import { generateRandomStudent } from "../utils/studentGenerator";
import { performSignupAttempt } from "./helpers/performSignup";
import {
  buildSignupSuiteReport,
  writeSignupReports,
} from "./helpers/reportGenerator";
import { attachJsonArtifact } from "../utils/artifacts";

/**
 * Single-student signup happy path.
 * Verifies HTTP 201, redirect to /login, and captures diagnostics.
 */
test.describe("Signup — single student", () => {
  test("signup.single — create one unique student account", async ({
    page,
    env,
    consoleLogs,
    networkLogs,
  }, testInfo) => {
    test.setTimeout(Math.max(env.testTimeoutMs, 90_000));

    const student = generateRandomStudent();

    const result = await performSignupAttempt({
      studentNumber: 1,
      student,
      page,
      consoleLogs,
      networkLogs,
      captureScreenshotOnFailure: true,
    });

    const report = buildSignupSuiteReport({
      suite: "signup.single",
      environment: env.name,
      baseUrl: env.baseUrl,
      apiUrl: env.apiUrl,
      results: [result],
    });
    const paths = writeSignupReports(report);
    await attachJsonArtifact(testInfo, "Signup_Test_Report", report);
    testInfo.annotations.push({
      type: "report",
      description: `${paths.jsonPath} | ${paths.mdPath}`,
    });

    expect(
      result.httpStatus,
      `Expected HTTP 201 for ${student.email}; got ${result.httpStatus}. Reason: ${result.failureReason}`
    ).toBe(201);
    expect(result.passed, result.failureReason ?? "Signup failed").toBe(true);
    expect(result.redirectedToLogin).toBe(true);
    expect(result.requestId).toBeTruthy();
  });
});
