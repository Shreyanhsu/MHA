import type {
  ConsoleLogEntry,
  NetworkLogEntry,
  SignupFailureClass,
} from "../../config/types";

export interface ClassifyInput {
  httpStatus: number | null;
  responseBody?: unknown;
  errorMessage?: string | null;
  consoleLogs?: ConsoleLogEntry[];
  networkLogs?: NetworkLogEntry[];
  timedOut?: boolean;
}

function bodyText(body: unknown): string {
  if (body == null) return "";
  if (typeof body === "string") return body;
  try {
    return JSON.stringify(body);
  } catch {
    return String(body);
  }
}

function extractDetail(body: unknown): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    return typeof detail === "string" ? detail : bodyText(detail);
  }
  return bodyText(body);
}

/**
 * Classify signup failure from HTTP/console/network evidence only.
 * Does not change application behaviour.
 */
export function classifySignupFailure(input: ClassifyInput): SignupFailureClass {
  if (input.timedOut) return "TIMEOUT";

  const detail = `${extractDetail(input.responseBody)} ${input.errorMessage ?? ""}`.toLowerCase();
  const consoleBlob = (input.consoleLogs ?? [])
    .map((e) => e.text)
    .join("\n")
    .toLowerCase();

  if (
    input.httpStatus == null &&
    (detail.includes("net::") ||
      detail.includes("network") ||
      detail.includes("econnrefused") ||
      detail.includes("fetch failed") ||
      (input.networkLogs ?? []).some((n) => !!n.failure))
  ) {
    return "NETWORK_ERROR";
  }

  if (
    detail.includes("timeout") ||
    detail.includes("timed out") ||
    consoleBlob.includes("timeout")
  ) {
    return "TIMEOUT";
  }

  // Prefer instrumentation events from frontend signup logger
  if (
    consoleBlob.includes("signup_auth_fail") ||
    consoleBlob.includes('"stage":"auth"') && consoleBlob.includes("fail")
  ) {
    if (
      consoleBlob.includes("signup_auth_fail") ||
      (consoleBlob.includes("auth_success\":false") &&
        !consoleBlob.includes("signup_profile"))
    ) {
      return "AUTH_FAILED";
    }
  }

  if (
    consoleBlob.includes("signup_profile_insert_fail") ||
    consoleBlob.includes("signup_profile_update_fail") ||
    consoleBlob.includes("signup_profile_lookup_fail") ||
    consoleBlob.includes('"error_class":"profile_insert_error"') ||
    consoleBlob.includes('"error_class":"profile_update_error"')
  ) {
    return "PROFILE_FAILED";
  }

  if (
    detail.includes("auth") ||
    detail.includes("sign_up") ||
    detail.includes("signup") && detail.includes("user") ||
    detail.includes("already registered") ||
    detail.includes("already been registered") ||
    detail.includes("user already") ||
    detail.includes("invalid login") ||
    detail.includes("rate limit") ||
    detail.includes("over_request_rate")
  ) {
    return "AUTH_FAILED";
  }

  if (
    detail.includes("profile") ||
    detail.includes("duplicate key") ||
    detail.includes("unique constraint") ||
    detail.includes("violates foreign key")
  ) {
    return "PROFILE_FAILED";
  }

  if (input.httpStatus != null && input.httpStatus >= 400) {
    return "HTTP_ERROR";
  }

  if (input.httpStatus == null) {
    return "NETWORK_ERROR";
  }

  return "UNKNOWN";
}
