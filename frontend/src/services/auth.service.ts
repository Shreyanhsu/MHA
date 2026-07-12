import { api } from "@/lib/api";
import { logSignup } from "@/lib/signupLogger";

export interface SignupPayload {
  email: string;
  password: string;
  full_name: string;
  date_of_birth: string; // YYYY-MM-DD
  college_name: string;
  course_name: string;
  course_year: number;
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
    // Complete payload — never shortened
    response_detail: detail,
    backend_exception: nested,
  };
}

export const signup = async (
  payload: SignupPayload,
  requestId?: string
) => {
  const started = performance.now();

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
        captured.http_status === 422
          ? "VALIDATION_ERROR"
          : captured.http_status == null
            ? "NETWORK_ERROR"
            : "UNKNOWN",
    });

    throw err;
  }
};

export const login = async (email: string, password: string) => {
  const { data } = await api.post("/auth/login", { email, password });
  return data; // { access_token, refresh_token }
};

export const getCurrentUser = async () => {
  const { data } = await api.get("/auth/me");
  return data;
};
