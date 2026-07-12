/**
 * Structured signup observability logger (diagnostics only).
 * Does not change application behaviour.
 */

export type SignupLogPayload = {
  event: string;
  stage: string;
  request_id?: string | null;
  duration_ms?: number;
  http_status?: number | null;
  user_id?: string | null;
  auth_success?: boolean;
  profile_success?: boolean;
  exception_type?: string;
  error_message?: string;
  response_detail?: unknown;
  email_mask?: string | null;
  email_hash?: string | null;
  client_attempt?: number;
  route?: string;
  error_class?: string;
  [key: string]: unknown;
};

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  if (!local) return `***@${domain}`;
  return `${local[0]}***@${domain}`;
}

/** SHA-256 hex digest of lowercased email (Web Crypto). */
export async function hashEmail(email: string): Promise<string> {
  const data = new TextEncoder().encode(email.trim().toLowerCase());
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function createRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `signup-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

export function logSignup(payload: SignupLogPayload): void {
  const line = {
    timestamp: new Date().toISOString(),
    service: "frontend",
    route: "/api/v1/auth/signup",
    ...payload,
  };
  // Structured console output for browser / Vercel client diagnostics
  // eslint-disable-next-line no-console
  console.info("[MHA_SIGNUP]", JSON.stringify(line));
}

export { maskEmail };
