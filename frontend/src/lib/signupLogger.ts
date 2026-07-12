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
  exception_class?: string;
  error_message?: string;
  response_detail?: unknown;
  backend_exception?: unknown;
  supabase_error_code?: string | null;
  supabase_message?: string | null;
  email_mask?: string | null;
  email_hash?: string | null;
  client_attempt?: number;
  route?: string;
  error_class?: string;
  network?: NetworkConnectionInfo | null;
  [key: string]: unknown;
};

export type NetworkConnectionInfo = {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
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

/**
 * Capture Network Information API fields when available.
 * Fails silently if unsupported — never affects UX.
 */
export function getNetworkConnectionInfo(): NetworkConnectionInfo | null {
  try {
    if (typeof navigator === "undefined") return null;
    const conn =
      (navigator as Navigator & { connection?: NetworkConnectionLike })
        .connection ||
      (navigator as Navigator & { mozConnection?: NetworkConnectionLike })
        .mozConnection ||
      (navigator as Navigator & { webkitConnection?: NetworkConnectionLike })
        .webkitConnection;
    if (!conn) return null;

    const info: NetworkConnectionInfo = {};
    if (typeof conn.effectiveType === "string") {
      info.effectiveType = conn.effectiveType;
    }
    if (typeof conn.downlink === "number") {
      info.downlink = conn.downlink;
    }
    if (typeof conn.rtt === "number") {
      info.rtt = conn.rtt;
    }
    if (typeof conn.saveData === "boolean") {
      info.saveData = conn.saveData;
    }
    return Object.keys(info).length > 0 ? info : null;
  } catch {
    return null;
  }
}

type NetworkConnectionLike = {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
};

export function logSignup(payload: SignupLogPayload): void {
  const network = getNetworkConnectionInfo();
  const line = {
    timestamp: new Date().toISOString(),
    service: "frontend",
    route: "/api/v1/auth/signup",
    ...(network ? { network } : {}),
    ...payload,
  };
  // Structured console output for browser / Vercel client diagnostics
  // eslint-disable-next-line no-console
  console.info("[MHA_SIGNUP]", JSON.stringify(line));
}

export { maskEmail };
