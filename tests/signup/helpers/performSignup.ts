import path from "path";
import { Page, Response } from "@playwright/test";
import { SignupPage } from "../../pages/SignupPage";
import { ConsoleLogCollector } from "../../utils/consoleCollector";
import { NetworkLogCollector } from "../../utils/networkCollector";
import { takeScreenshot } from "../../utils/screenshot";
import { createRequestId } from "../../utils/requestId";
import type {
  StudentCredentials,
  SignupAttemptResult,
} from "../../config/types";
import { classifySignupFailure } from "./failureClassifier";

function isSignupApiResponse(response: Response): boolean {
  const url = response.url();
  return url.includes("/auth/signup") && response.request().method() === "POST";
}

function headerValue(
  headers: Record<string, string>,
  name: string
): string | null {
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === lower) return v;
  }
  return null;
}

export interface PerformSignupOptions {
  studentNumber: number;
  student: StudentCredentials;
  page: Page;
  consoleLogs?: ConsoleLogCollector;
  networkLogs?: NetworkLogCollector;
  captureScreenshotOnFailure?: boolean;
  /**
   * When true, page is already on /signup with fields filled —
   * only submit (used for concurrent burst).
   */
  submitOnly?: boolean;
}

/**
 * Executes one signup attempt and returns a structured result.
 * Observes POST /auth/signup for status, body, and X-Request-ID.
 */
export async function performSignupAttempt(
  options: PerformSignupOptions
): Promise<SignupAttemptResult> {
  const {
    studentNumber,
    student,
    page,
    captureScreenshotOnFailure = true,
    submitOnly = false,
  } = options;

  const consoleLogs = options.consoleLogs ?? new ConsoleLogCollector(page);
  const networkLogs = options.networkLogs ?? new NetworkLogCollector(page);
  if (!options.consoleLogs) consoleLogs.start();
  if (!options.networkLogs) networkLogs.start();

  const signupPage = new SignupPage(page);
  const clientRequestId = createRequestId("signup");

  let httpStatus: number | null = null;
  let requestId: string | null = clientRequestId;
  let responseBody: unknown = null;
  let timedOut = false;
  let failureReason: string | null = null;
  let redirectedToLogin = false;
  let screenshotPath: string | null = null;

  const started = Date.now();

  try {
    if (!submitOnly) {
      await signupPage.open();
      await signupPage.fillStudentDetails(student);
    }

    const responsePromise = page.waitForResponse(isSignupApiResponse, {
      timeout: 60_000,
    });

    await signupPage.submit();

    let response: Response;
    try {
      response = await responsePromise;
    } catch (err) {
      timedOut = true;
      failureReason =
        err instanceof Error ? err.message : "Timed out waiting for signup API";
      throw err;
    }

    httpStatus = response.status();
    requestId =
      headerValue(response.headers(), "x-request-id") || clientRequestId;

    try {
      responseBody = await response.json();
    } catch {
      responseBody = await response.text().catch(() => null);
    }

    if (httpStatus === 201) {
      await page.waitForURL(/\/login/, { timeout: 15_000 });
      redirectedToLogin = page.url().includes("/login");
    } else {
      const uiError = await signupPage.getDisplayedError();
      failureReason =
        uiError ||
        (typeof responseBody === "object" &&
        responseBody &&
        "detail" in responseBody
          ? String((responseBody as { detail: unknown }).detail)
          : `Signup HTTP ${httpStatus}`);
    }
  } catch (err) {
    if (!failureReason) {
      failureReason = err instanceof Error ? err.message : String(err);
    }
    if (
      failureReason.toLowerCase().includes("timeout") ||
      failureReason.toLowerCase().includes("timed out")
    ) {
      timedOut = true;
    }
  }

  const durationMs = Date.now() - started;
  const passed = httpStatus === 201 && redirectedToLogin;

  if (!passed && captureScreenshotOnFailure) {
    try {
      screenshotPath = await takeScreenshot(
        page,
        `signup_fail_student_${studentNumber}`
      );
    } catch {
      screenshotPath = null;
    }
  }

  const consoleEntries = consoleLogs.getEntries();
  const networkEntries = networkLogs.getEntries();

  const failureClass = passed
    ? null
    : classifySignupFailure({
        httpStatus,
        responseBody,
        errorMessage: failureReason,
        consoleLogs: consoleEntries,
        networkLogs: networkEntries,
        timedOut,
      });

  return {
    studentNumber,
    fullName: student.fullName,
    email: student.email,
    username: student.username,
    httpStatus,
    requestId,
    durationMs,
    passed,
    failureReason: passed ? null : failureReason,
    failureClass,
    redirectedToLogin,
    consoleLogs: consoleEntries,
    networkLogs: networkEntries,
    screenshotPath,
    traceHint: passed
      ? null
      : path.join("tests", "artifacts", "(playwright retain-on-failure trace)"),
    videoHint: passed
      ? null
      : path.join("tests", "artifacts", "(playwright retain-on-failure video)"),
    responseBody,
  };
}
