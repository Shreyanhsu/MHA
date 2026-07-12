import { test as base, expect } from "@playwright/test";
import {
  SignupPage,
  LoginPage,
  HomePage,
  DashboardPage,
  AssessmentPage,
} from "../pages";
import { ConsoleLogCollector } from "../utils/consoleCollector";
import { NetworkLogCollector } from "../utils/networkCollector";
import { attachConsoleLogs, attachNetworkLogs } from "../utils/artifacts";
import { takeFailureScreenshot } from "../utils/screenshot";
import { loadTestEnv } from "../config/env";

type MhaFixtures = {
  env: ReturnType<typeof loadTestEnv>;
  signupPage: SignupPage;
  loginPage: LoginPage;
  homePage: HomePage;
  dashboardPage: DashboardPage;
  assessmentPage: AssessmentPage;
  consoleLogs: ConsoleLogCollector;
  networkLogs: NetworkLogCollector;
};

/**
 * Extended Playwright test with Page Objects + diagnostic collectors.
 * On failure: screenshot + console/network JSON attachments.
 */
export const test = base.extend<MhaFixtures>({
  env: async ({}, use) => {
    await use(loadTestEnv());
  },

  consoleLogs: async ({ page }, use, testInfo) => {
    const collector = new ConsoleLogCollector(page);
    collector.start();
    await use(collector);
    if (testInfo.status !== testInfo.expectedStatus) {
      await attachConsoleLogs(testInfo, collector.getEntries());
    }
  },

  networkLogs: async ({ page }, use, testInfo) => {
    const collector = new NetworkLogCollector(page);
    collector.start();
    await use(collector);
    if (testInfo.status !== testInfo.expectedStatus) {
      await attachNetworkLogs(testInfo, collector.getEntries());
    }
  },

  signupPage: async ({ page }, use) => {
    await use(new SignupPage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },

  assessmentPage: async ({ page }, use) => {
    await use(new AssessmentPage(page));
  },
});

test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status !== testInfo.expectedStatus) {
    await takeFailureScreenshot(page, testInfo).catch(() => {
      /* page may already be closed */
    });
  }
});

export { expect };
