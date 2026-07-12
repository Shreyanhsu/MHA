import { defineConfig, devices } from "@playwright/test";
import path from "path";
import { loadTestEnv } from "./tests/config/env";

const env = loadTestEnv();

/**
 * Playwright configuration — MHA E2E framework.
 * Artifacts and reports live under tests/.
 */
export default defineConfig({
  testDir: "./tests",
  testMatch: ["**/*.spec.ts"],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: env.workers,
  timeout: env.testTimeoutMs,
  expect: {
    timeout: env.expectTimeoutMs,
  },

  outputDir: path.join("tests", "artifacts"),

  reporter: [
    ["list"],
    [
      "html",
      {
        outputFolder: path.join("tests", "reports", "html"),
        open: "never",
      },
    ],
    [
      "json",
      {
        outputFile: path.join("tests", "reports", "results.json"),
      },
    ],
    [
      "junit",
      {
        outputFile: path.join("tests", "reports", "junit.xml"),
      },
    ],
  ],

  use: {
    baseURL: env.baseUrl,
    headless: env.headless,
    actionTimeout: env.actionTimeoutMs,
    navigationTimeout: env.navigationTimeoutMs,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    ignoreHTTPSErrors: true,
    viewport: { width: 1280, height: 720 },
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"] },
    },
    {
      name: "msedge",
      use: {
        ...devices["Desktop Edge"],
        channel: "msedge",
      },
    },
  ],

  /* Placeholder dirs for future suite organization — no specs in Stage 1 */
  /* signup/ login/ reserved for Stage 2+ */
});
