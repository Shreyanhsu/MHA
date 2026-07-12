import { Page } from "@playwright/test";
import type { ConsoleLogEntry } from "../config/types";
import { nowIso } from "./timestamp";

/**
 * Attaches console listeners and accumulates browser console output.
 */
export class ConsoleLogCollector {
  private readonly entries: ConsoleLogEntry[] = [];
  private attached = false;

  constructor(private readonly page: Page) {}

  start(): void {
    if (this.attached) return;
    this.attached = true;

    this.page.on("console", (msg) => {
      this.entries.push({
        type: msg.type(),
        text: msg.text(),
        timestamp: nowIso(),
        location: msg.location()?.url,
      });
    });

    this.page.on("pageerror", (err) => {
      this.entries.push({
        type: "pageerror",
        text: err.message,
        timestamp: nowIso(),
      });
    });
  }

  getEntries(): ConsoleLogEntry[] {
    return [...this.entries];
  }

  getSignupDiagnosticLogs(): ConsoleLogEntry[] {
    return this.entries.filter(
      (e) => e.text.includes("[MHA_SIGNUP]") || e.text.includes("SIGNUP_")
    );
  }

  clear(): void {
    this.entries.length = 0;
  }
}
