import fs from "fs";
import path from "path";
import { Page, TestInfo } from "@playwright/test";
import { compactTimestamp } from "./timestamp";

const SCREENSHOT_ROOT = path.join("tests", "screenshots");

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

/**
 * Screenshot helpers — explicit captures plus failure naming convention.
 */
export async function takeScreenshot(
  page: Page,
  name: string,
  testInfo?: TestInfo
): Promise<string> {
  ensureDir(SCREENSHOT_ROOT);
  const safe = name.replace(/[^a-z0-9-_]+/gi, "_");
  const filePath = path.join(
    SCREENSHOT_ROOT,
    `${compactTimestamp()}_${safe}.png`
  );
  await page.screenshot({ path: filePath, fullPage: true });

  if (testInfo) {
    await testInfo.attach(safe, {
      path: filePath,
      contentType: "image/png",
    });
  }

  return filePath;
}

export async function takeFailureScreenshot(
  page: Page,
  testInfo: TestInfo
): Promise<string> {
  return takeScreenshot(
    page,
    `FAIL_${testInfo.title}`,
    testInfo
  );
}
