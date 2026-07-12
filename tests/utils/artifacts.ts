import fs from "fs";
import path from "path";
import { TestInfo } from "@playwright/test";
import type { ConsoleLogEntry, NetworkLogEntry } from "../config/types";
import { compactTimestamp } from "./timestamp";

const LOG_ROOT = path.join("tests", "artifacts", "logs");

function ensureDir(dir: string): void {
  fs.mkdirSync(dir, { recursive: true });
}

export async function attachJsonArtifact(
  testInfo: TestInfo,
  name: string,
  data: unknown
): Promise<string> {
  ensureDir(LOG_ROOT);
  const filePath = path.join(
    LOG_ROOT,
    `${compactTimestamp()}_${name.replace(/[^a-z0-9-_]+/gi, "_")}.json`
  );
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  await testInfo.attach(name, {
    path: filePath,
    contentType: "application/json",
  });
  return filePath;
}

export async function attachConsoleLogs(
  testInfo: TestInfo,
  entries: ConsoleLogEntry[]
): Promise<string> {
  return attachJsonArtifact(testInfo, "console-logs", entries);
}

export async function attachNetworkLogs(
  testInfo: TestInfo,
  entries: NetworkLogEntry[]
): Promise<string> {
  return attachJsonArtifact(testInfo, "network-logs", entries);
}
