import { api } from "@/lib/api";
import { logSignup } from "@/lib/signupLogger";
import { logLogin } from "@/lib/loginLogger";

export interface SignupPayload {
  email: string;
  password: string;
  full_name: string;
  date_of_birth: string; // YYYY-MM-DD
  college_name: string;
  course_name: string;
  course_year: number;
}

export type SignupRetryInfo = {
  attempt: number;
  maxAttempts: number;
  delayMs: number;
};

const FRONTEND_RATE_LIMIT_MAX_ATTEMPTS = 3;
const FRONTEND_RATE_LIMIT_DELAYS_MS = [1000, 2000, 4000];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Extract structured Supabase / backend error fields without truncating. */
function captureBackendException(err: any): {
  exception_class: string;
  supabase_error_code: string | null;
  supabase_message: string | null;
  http_status: number | null;
  request_id: string | null;
  response_detail: unknown;
  backend_exception: unknown;
} {
  const status = err?.response?.status ?? null;
  const detail = err?.response?.data ?? null;
  const echoedId =
    (err?.response?.headers?.["x-request-id"] as string | undefined) || null;

  const nested =
    detail && typeof detail === "object" && "detail" in detail
      ? (detail as { detail: unknown }).detail
      : detail;

  const nestedObj =
    nested && typeof nested === "object"
      ? (nested as Record<string, unknown>)
      : null;

  return {
    exception_class: err?.name || "Error",
    supabase_error_code:
      (nestedObj?.code as string | undefined) ??
      (nestedObj?.error_code as string | undefined) ??
      (nestedObj?.supabase_error_code as string | undefined) ??
      null,
    supabase_message:
      (nestedObj?.message as string | undefined) ??
      (nestedObj?.msg as string | undefined) ??
      (typeof nested === "string" ? nested : null) ??
      (typeof err?.message === "string" ? err.message : null),
    http_status: status,
    request_id: echoedId,
    response_detail: detail,
    backend_exception: nested,
  };
}

function isRateLimitResponse(err: any): boolean {
  const status = err?.response?.status;
  if (status === 429) return true;
  const detail = err?.response?.data?.detail;
  if (detail && typeof detail === "object" && detail.code === "RATE_LIMIT") {
    return true;
  }
  const text =
    typeof detail === "string"
      ? detail
      : detail && typeof detail === "object"
        ? JSON.stringify(detail)
        : "";
  return (
    text.toLowerCase().includes("request rate limit reached") ||
    text.toLowerCase().includes("over_request_rate_limit") ||
    text.toLowerCase().includes('"code":"rate_limit"') ||
    text.toLowerCase().includes('"code": "rate_limit"')
  );
}

async function postSignupOnce(
  payload: SignupPayload,
  requestId: string | undefined,
  started: number
) {
  logSignup({
    event: "SIGNUP_API_REQUEST",
    stage: "API_REQUEST_SENT",
    request_id: requestId,
  });

  try {
    const { data, status, headers } = await api.post("/auth/signup", payload, {
      headers: requestId ? { "X-Request-ID": requestId } : undefined,
    });

    const echoedId =
      (headers?.["x-request-id"] as string | undefined) || requestId;

    logSignup({
      event: "SIGNUP_API_RESPONSE",
      stage: "API_RESPONSE_RECEIVED",
      request_id: echoedId,
      duration_ms: Math.round(performance.now() - started),
      http_status: status,
      user_id: data?.user_id ?? null,
      auth_success: true,
      profile_success: true,
    });

    return data;
  } catch (err: any) {
    const captured = captureBackendException(err);
    const echoedId = captured.request_id || requestId;

    logSignup({
      event: "SIGNUP_API_ERROR",
      stage: "API_RESPONSE_RECEIVED",
      request_id: echoedId,
      duration_ms: Math.round(performance.now() - started),
      http_status: captured.http_status,
      exception_class: captured.exception_class,
      exception_type: captured.exception_class,
      error_message: err?.message,
      response_detail: captured.response_detail,
      backend_exception: captured.backend_exception,
      supabase_error_code: captured.supabase_error_code,
      supabase_message: captured.supabase_message,
      auth_success: false,
      profile_success: false,
      error_class:
        captured.http_status === 429
          ? "RATE_LIMIT"
          : captured.http_status === 422
            ? "VALIDATION_ERROR"
            : captured.http_status == null
              ? "NETWORK_ERROR"
              : "UNKNOWN",
    });

    throw err;
  }
}

export const signup = async (
  payload: SignupPayload,
  requestId?: string,
  options?: {
    onRateLimitRetry?: (info: SignupRetryInfo) => void;
  }
) => {
  const started = performance.now();
  let lastError: any = null;

  for (
    let attempt = 1;
    attempt <= FRONTEND_RATE_LIMIT_MAX_ATTEMPTS;
    attempt++
  ) {
    try {
      const data = await postSignupOnce(payload, requestId, started);
      if (attempt > 1) {
        logSignup({
          event: "SIGNUP_RETRY_SUCCESS",
          stage: "UI_RETRY",
          request_id: requestId,
          attempt,
          max_attempts: FRONTEND_RATE_LIMIT_MAX_ATTEMPTS,
          duration_ms: Math.round(performance.now() - started),
          http_status: 201,
        });
      }
      return data;
    } catch (err: any) {
      lastError = err;
      if (!isRateLimitResponse(err)) {
        throw err;
      }

      const captured = captureBackendException(err);
      const delayMs = FRONTEND_RATE_LIMIT_DELAYS_MS[attempt - 1];

      logSignup({
        event: "SIGNUP_RETRY",
        stage: "UI_RETRY",
        request_id: captured.request_id || requestId,
        attempt,
        delay_ms: delayMs,
        max_attempts: FRONTEND_RATE_LIMIT_MAX_ATTEMPTS,
        http_status: captured.http_status,
        supabase_error_code:
          captured.supabase_error_code || "over_request_rate_limit",
        supabase_message: captured.supabase_message,
        backend_exception: captured.backend_exception,
      });

      options?.onRateLimitRetry?.({
        attempt,
        maxAttempts: FRONTEND_RATE_LIMIT_MAX_ATTEMPTS,
        delayMs,
      });

      if (attempt >= FRONTEND_RATE_LIMIT_MAX_ATTEMPTS) {
        await sleep(delayMs);
        logSignup({
          event: "SIGNUP_RETRY_FAILED",
          stage: "UI_RETRY",
          request_id: captured.request_id || requestId,
          attempt,
          max_attempts: FRONTEND_RATE_LIMIT_MAX_ATTEMPTS,
          http_status: captured.http_status,
          supabase_error_code:
            captured.supabase_error_code || "over_request_rate_limit",
          supabase_message: captured.supabase_message,
        });
        throw err;
      }

      await sleep(delayMs);
    }
  }

  throw lastError;
};

export const login = async (
  email: string,
  password: string,
  requestId?: string
) => {
  const started = performance.now();
  const rid = requestId;

  logLogin({
    event: "LOGIN_API_REQUEST",
    stage: "API_REQUEST_SENT",
    request_id: rid ?? null,
  });

  try {
    const { data, status, headers } = await api.post(
      "/auth/login",
      { email, password },
      {
        headers: rid ? { "X-Request-ID": rid } : undefined,
      }
    );

    const echoedId =
      (headers?.["x-request-id"] as string | undefined) || rid || null;

    logLogin({
      event: "LOGIN_API_RESPONSE",
      stage: "API_RESPONSE_RECEIVED",
      request_id: echoedId,
      duration_ms: Math.round(performance.now() - started),
      http_status: status,
      auth_success: true,
      // Never log token values — presence only
      access_token_returned: Boolean(data?.access_token),
      refresh_token_returned: Boolean(data?.refresh_token),
    });

    return data; // { access_token, refresh_token }
  } catch (err: any) {
    const captured = captureBackendException(err);
    const echoedId = captured.request_id || rid || null;

    logLogin({
      event: "LOGIN_API_RESPONSE",
      stage: "API_RESPONSE_RECEIVED",
      request_id: echoedId,
      duration_ms: Math.round(performance.now() - started),
      http_status: captured.http_status,
      exception_class: captured.exception_class,
      exception_type: captured.exception_class,
      error_message: err?.message,
      response_detail: captured.response_detail,
      backend_exception: captured.backend_exception,
      supabase_error_code: captured.supabase_error_code,
      supabase_message: captured.supabase_message,
      auth_success: false,
      error_class:
        captured.http_status === 401
          ? "LOGIN_AUTH_FAIL"
          : captured.http_status === 422
            ? "VALIDATION_ERROR"
            : captured.http_status == null
              ? "NETWORK_ERROR"
              : "UNKNOWN",
    });

    throw err;
  }
};

export const getCurrentUser = async () => {
  const { data } = await api.get("/auth/me");
  return data;
};
