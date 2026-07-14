/**
 * Auth error → UX mapping (presentation only).
 * Does not change API behaviour.
 */

export type AuthErrorCode =
  | "USER_ALREADY_EXISTS"
  | "INVALID_CREDENTIALS"
  | "USER_NOT_FOUND"
  | "RATE_LIMIT"
  | "QUEUE_TIMEOUT"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR"
  | "VALIDATION_ERROR";

export type ParsedAuthError = {
  code: AuthErrorCode;
  message: string;
  httpStatus: number | null;
  rawDetail: unknown;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : null;
}

/** Extract structured detail from an axios-like error. */
export function parseAuthError(err: unknown): ParsedAuthError {
  const e = err as {
    message?: string;
    code?: string;
    response?: {
      status?: number;
      data?: { detail?: unknown };
    };
    request?: unknown;
  };

  const httpStatus = e?.response?.status ?? null;
  const detail = e?.response?.data?.detail;
  const detailObj = asRecord(detail);
  const detailCode =
    (typeof detailObj?.code === "string" ? detailObj.code : null) ||
    (typeof detailObj?.error_code === "string" ? detailObj.error_code : null);
  const detailMessage =
    (typeof detailObj?.message === "string" ? detailObj.message : null) ||
    (typeof detail === "string" ? detail : null);

  // Network / no response
  if (!e?.response && (e?.request != null || e?.code === "ERR_NETWORK")) {
    return {
      code: "NETWORK_ERROR",
      message: detailMessage || e?.message || "Network error",
      httpStatus: null,
      rawDetail: detail ?? null,
    };
  }

  if (detailCode && isAuthErrorCode(detailCode)) {
    return {
      code: detailCode,
      message: detailMessage || e?.message || detailCode,
      httpStatus,
      rawDetail: detail,
    };
  }

  // Fallbacks from status / text (backward compatible)
  const text = (detailMessage || e?.message || "").toLowerCase();

  if (httpStatus === 429 || text.includes("rate limit") || text.includes("over_request_rate")) {
    return {
      code: "RATE_LIMIT",
      message: detailMessage || "Rate limited",
      httpStatus,
      rawDetail: detail,
    };
  }

  if (
    httpStatus === 503 ||
    text.includes("temporarily busy") ||
    text.includes("queue")
  ) {
    return {
      code: "QUEUE_TIMEOUT",
      message: detailMessage || "Queue timeout",
      httpStatus,
      rawDetail: detail,
    };
  }

  if (
    text.includes("already registered") ||
    text.includes("already exists") ||
    text.includes("user_already_exists")
  ) {
    return {
      code: "USER_ALREADY_EXISTS",
      message: detailMessage || "User already registered",
      httpStatus,
      rawDetail: detail,
    };
  }

  if (httpStatus === 422) {
    return {
      code: "VALIDATION_ERROR",
      message: detailMessage || "Validation failed",
      httpStatus,
      rawDetail: detail,
    };
  }

  if (httpStatus === 401) {
    return {
      code: "INVALID_CREDENTIALS",
      message: detailMessage || "Invalid email or password",
      httpStatus,
      rawDetail: detail,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: detailMessage || e?.message || "Unknown error",
    httpStatus,
    rawDetail: detail ?? null,
  };
}

function isAuthErrorCode(value: string): value is AuthErrorCode {
  return (
    value === "USER_ALREADY_EXISTS" ||
    value === "INVALID_CREDENTIALS" ||
    value === "USER_NOT_FOUND" ||
    value === "RATE_LIMIT" ||
    value === "QUEUE_TIMEOUT" ||
    value === "NETWORK_ERROR" ||
    value === "UNKNOWN_ERROR" ||
    value === "VALIDATION_ERROR"
  );
}

export const SIGNUP_COPY = {
  USER_ALREADY_EXISTS: {
    lines: [
      "This email is already registered.",
      "Please log in instead.",
    ],
    actionLabel: "Go to Login" as const,
  },
  RATE_LIMIT: {
    lines: [
      "High traffic detected.",
      "Your account request is being processed.",
      "Please keep this page open.",
    ],
  },
  QUEUE_TIMEOUT: {
    lines: [
      "Your request is taking longer than expected.",
      "Please wait a little longer before trying again.",
    ],
  },
  VALIDATION_ERROR: {
    lines: ["Please complete all required fields correctly."],
  },
  NETWORK_ERROR: {
    lines: [
      "Unable to reach the server.",
      "Check your internet connection.",
    ],
  },
  UNKNOWN_ERROR: {
    lines: ["Unable to create account. Please try again."],
  },
  SUCCESS: "Account created successfully.",
} as const;

export const LOGIN_COPY = {
  INVALID_CREDENTIALS: {
    lines: ["Incorrect email or password."],
  },
  USER_NOT_FOUND: {
    lines: [
      "No account was found with this email.",
      "Please sign up first.",
    ],
    actionLabel: "Go to Signup" as const,
  },
  NETWORK_ERROR: {
    lines: ["Unable to contact the server."],
  },
  UNKNOWN_ERROR: {
    lines: ["Something went wrong while signing in."],
  },
  SUCCESS: "Welcome back!",
} as const;
