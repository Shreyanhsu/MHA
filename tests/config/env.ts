/**
 * Environment loader for Playwright tests.
 * Supports development | production via TEST_ENV.
 */
import path from "path";
import dotenv from "dotenv";

export type TestEnvironmentName = "development" | "production";

export interface TestEnv {
  name: TestEnvironmentName;
  baseUrl: string;
  apiUrl: string;
  headless: boolean;
  testTimeoutMs: number;
  expectTimeoutMs: number;
  actionTimeoutMs: number;
  navigationTimeoutMs: number;
  concurrentUsers: number;
  workers: number;
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === "") return fallback;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

function parseIntEnv(value: string | undefined, fallback: number): number {
  if (value === undefined || value === "") return fallback;
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? n : fallback;
}

function loadDotenvFile(filePath: string, override: boolean): void {
  dotenv.config({ path: filePath, override, quiet: true });
}

function assertUsableUrl(label: string, value: string): void {
  if (!value || value.includes("your-frontend") || value.includes("your-backend")) {
    throw new Error(
      `[Playwright env] ${label} is missing or still a placeholder (${value}). ` +
        `Set it in tests/config/.env.local or tests/config/.env.production and save the file.`
    );
  }
}

export function loadTestEnv(): TestEnv {
  const name = (process.env.TEST_ENV || "development").toLowerCase() as TestEnvironmentName;

  const envFile =
    name === "production"
      ? path.join("tests", "config", ".env.production")
      : path.join("tests", "config", ".env.development");

  loadDotenvFile(envFile, false);
  loadDotenvFile(path.join("tests", "config", ".env.local"), true);

  const defaults =
    name === "production"
      ? {
          baseUrl: "https://your-frontend.vercel.app",
          apiUrl: "https://your-backend.onrender.com/api/v1",
          headless: true,
          workers: 4,
        }
      : {
          baseUrl: "http://localhost:5173",
          apiUrl: "http://localhost:8000/api/v1",
          headless: true,
          workers: 2,
        };

  const env: TestEnv = {
    name: name === "production" ? "production" : "development",
    baseUrl: (process.env.BASE_URL || defaults.baseUrl).replace(/\/$/, ""),
    apiUrl: (process.env.API_URL || defaults.apiUrl).replace(/\/$/, ""),
    headless: parseBool(process.env.HEADED, false)
      ? false
      : parseBool(process.env.HEADLESS, defaults.headless),
    testTimeoutMs: parseIntEnv(process.env.TEST_TIMEOUT_MS, 60_000),
    expectTimeoutMs: parseIntEnv(process.env.EXPECT_TIMEOUT_MS, 10_000),
    actionTimeoutMs: parseIntEnv(process.env.ACTION_TIMEOUT_MS, 15_000),
    navigationTimeoutMs: parseIntEnv(process.env.NAVIGATION_TIMEOUT_MS, 30_000),
    concurrentUsers: parseIntEnv(process.env.CONCURRENT_USERS, 30),
    workers: parseIntEnv(process.env.PLAYWRIGHT_WORKERS, defaults.workers),
  };

  // Adaptive concurrency knobs (optional; read by signup.adaptive.spec.ts via process.env)
  // CONCURRENCY_START=10 CONCURRENCY_STEP=5 CONCURRENCY_MAX=50 AVG_SIGNUP_DURATION_MS=12000

  // Fail fast when production placeholders would hit a non-existent host
  if (env.name === "production") {
    assertUsableUrl("BASE_URL", env.baseUrl);
    assertUsableUrl("API_URL", env.apiUrl);
  }

  return env;
}
