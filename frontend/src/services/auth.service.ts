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
    const status = err?.response?.status ?? null;
    const detail = err?.response?.data ?? null;
    const echoedId =
      (err?.response?.headers?.["x-request-id"] as string | undefined) ||
      requestId;

    logSignup({
      event: "SIGNUP_API_ERROR",
      stage: "API_RESPONSE_RECEIVED",
      request_id: echoedId,
      duration_ms: Math.round(performance.now() - started),
      http_status: status,
      exception_type: err?.name || "Error",
      error_message: err?.message,
      response_detail: detail,
      auth_success: false,
      profile_success: false,
      error_class:
        status === 422
          ? "VALIDATION_ERROR"
          : status == null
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
