/**
 * Structured login observability logger (diagnostics only).
 * Does not change application behaviour.
 */

import {
  createRequestId,
  getNetworkConnectionInfo,
  hashEmail,
  maskEmail,
  type NetworkConnectionInfo,
} from "@/lib/signupLogger";

export type LoginLogPayload = {
  event: string;
  stage: string;
  request_id?: string | null;
  duration_ms?: number;
  http_status?: number | null;
  user_id?: string | null;
  auth_success?: boolean;
  profile_success?: boolean;
  exception_type?: string;
  exception_class?: string;
  error_message?: string;
  response_detail?: unknown;
  backend_exception?: unknown;
  supabase_error_code?: string | null;
  supabase_message?: string | null;
  email_mask?: string | null;
  email_hash?: string | null;
  route?: string;
  error_class?: string;
  network?: NetworkConnectionInfo | null;
  [key: string]: unknown;
};

export function logLogin(payload: LoginLogPayload): void {
  const network = getNetworkConnectionInfo();
  const line = {
    timestamp: new Date().toISOString(),
    service: "frontend",
    route: "/api/v1/auth/login",
    ...(network ? { network } : {}),
    ...payload,
  };
  // Structured console output for browser / client diagnostics
  // eslint-disable-next-line no-console
  console.info("[MHA_LOGIN]", JSON.stringify(line));
}

export { createRequestId, hashEmail, maskEmail };
