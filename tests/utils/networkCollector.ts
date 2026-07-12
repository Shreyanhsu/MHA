import { Page, Request, Response } from "@playwright/test";
import type { NetworkLogEntry } from "../config/types";
import { nowIso } from "./timestamp";

/**
 * Captures request/response metadata for diagnostics (auth, signup, API).
 */
export class NetworkLogCollector {
  private readonly entries: NetworkLogEntry[] = [];
  private attached = false;

  constructor(private readonly page: Page) {}

  start(): void {
    if (this.attached) return;
    this.attached = true;

    this.page.on("request", (request: Request) => {
      this.entries.push({
        method: request.method(),
        url: request.url(),
        resourceType: request.resourceType(),
        timestamp: nowIso(),
        requestHeaders: this.sanitizeHeaders(request.headers()),
      });
    });

    this.page.on("response", (response: Response) => {
      const request = response.request();
      this.entries.push({
        method: request.method(),
        url: response.url(),
        status: response.status(),
        resourceType: request.resourceType(),
        timestamp: nowIso(),
      });
    });

    this.page.on("requestfailed", (request: Request) => {
      this.entries.push({
        method: request.method(),
        url: request.url(),
        resourceType: request.resourceType(),
        timestamp: nowIso(),
        failure: request.failure()?.errorText,
      });
    });
  }

  private sanitizeHeaders(
    headers: Record<string, string>
  ): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [key, value] of Object.entries(headers)) {
      const lower = key.toLowerCase();
      if (lower === "authorization" || lower === "cookie") {
        out[key] = "[REDACTED]";
      } else {
        out[key] = value;
      }
    }
    return out;
  }

  getEntries(): NetworkLogEntry[] {
    return [...this.entries];
  }

  getApiCalls(apiUrlSubstring = "/auth/"): NetworkLogEntry[] {
    return this.entries.filter((e) => e.url.includes(apiUrlSubstring));
  }

  getSignupRequests(): NetworkLogEntry[] {
    return this.entries.filter((e) => e.url.includes("/auth/signup"));
  }

  clear(): void {
    this.entries.length = 0;
  }
}
