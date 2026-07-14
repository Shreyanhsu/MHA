/**
 * Auth-specific toast helpers (UX only).
 */

import type { CSSProperties } from "react";
import toast from "react-hot-toast";
import {
  LOGIN_COPY,
  SIGNUP_COPY,
  type AuthErrorCode,
  type ParsedAuthError,
} from "@/lib/authErrors";

const baseStyle: CSSProperties = {
  background: "#0f766e",
  color: "#fff",
  padding: "14px 16px",
  borderRadius: "12px",
  maxWidth: "360px",
  boxShadow: "0 18px 40px -20px rgba(15, 23, 42, 0.55)",
  fontSize: "14px",
  lineHeight: 1.45,
};

const errorStyle: CSSProperties = {
  ...baseStyle,
  background: "#b91c1c",
};

function ToastBody({
  lines,
  actionLabel,
  onAction,
  toastId,
}: {
  lines: readonly string[];
  actionLabel?: string;
  onAction?: () => void;
  toastId: string;
}) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div>
        {lines.map((line) => (
          <div key={line}>{line}</div>
        ))}
      </div>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={() => {
            onAction();
            toast.dismiss(toastId);
          }}
          style={{
            alignSelf: "flex-start",
            background: "rgba(255,255,255,0.95)",
            color: "#0f766e",
            border: "none",
            borderRadius: 8,
            padding: "8px 12px",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

function showMultiline(
  lines: readonly string[],
  opts?: {
    actionLabel?: string;
    onAction?: () => void;
    duration?: number;
    variant?: "error" | "info" | "success";
  }
) {
  const variant = opts?.variant ?? "error";
  const style =
    variant === "success"
      ? { ...baseStyle, background: "#059669" }
      : variant === "info"
        ? { ...baseStyle, background: "#0e7490" }
        : errorStyle;

  return toast.custom(
    (t) => (
      <div style={style}>
        <ToastBody
          lines={lines}
          actionLabel={opts?.actionLabel}
          onAction={opts?.onAction}
          toastId={t.id}
        />
      </div>
    ),
    { duration: opts?.duration ?? 6000 }
  );
}

export function showSignupSuccessToast() {
  return toast.success(SIGNUP_COPY.SUCCESS, {
    duration: 2000,
    style: {
      background: "#059669",
      color: "#fff",
      fontWeight: 500,
    },
  });
}

export function showLoginSuccessToast() {
  return toast.success(LOGIN_COPY.SUCCESS, {
    duration: 2500,
    style: {
      background: "#059669",
      color: "#fff",
      fontWeight: 500,
    },
  });
}

export function showSignupValidationToast() {
  return showMultiline(SIGNUP_COPY.VALIDATION_ERROR.lines, {
    duration: 4000,
  });
}

export function showSignupAuthErrorToast(
  parsed: ParsedAuthError,
  opts?: { onGoLogin?: () => void }
) {
  const code = parsed.code;

  if (code === "USER_ALREADY_EXISTS") {
    return showMultiline(SIGNUP_COPY.USER_ALREADY_EXISTS.lines, {
      actionLabel: SIGNUP_COPY.USER_ALREADY_EXISTS.actionLabel,
      onAction: opts?.onGoLogin,
      duration: 9000,
    });
  }

  if (code === "RATE_LIMIT") {
    return showMultiline(SIGNUP_COPY.RATE_LIMIT.lines, {
      variant: "info",
      duration: 8000,
    });
  }

  if (code === "QUEUE_TIMEOUT") {
    return showMultiline(SIGNUP_COPY.QUEUE_TIMEOUT.lines, {
      duration: 7000,
    });
  }

  if (code === "VALIDATION_ERROR") {
    return showMultiline(SIGNUP_COPY.VALIDATION_ERROR.lines);
  }

  if (code === "NETWORK_ERROR") {
    return showMultiline(SIGNUP_COPY.NETWORK_ERROR.lines);
  }

  return showMultiline(SIGNUP_COPY.UNKNOWN_ERROR.lines);
}

export function showLoginAuthErrorToast(
  parsed: ParsedAuthError,
  opts?: { onGoSignup?: () => void }
) {
  const code: AuthErrorCode = parsed.code;

  if (code === "USER_NOT_FOUND") {
    return showMultiline(LOGIN_COPY.USER_NOT_FOUND.lines, {
      actionLabel: LOGIN_COPY.USER_NOT_FOUND.actionLabel,
      onAction: opts?.onGoSignup,
      duration: 9000,
    });
  }

  if (code === "INVALID_CREDENTIALS") {
    return showMultiline(LOGIN_COPY.INVALID_CREDENTIALS.lines);
  }

  if (code === "NETWORK_ERROR") {
    return showMultiline(LOGIN_COPY.NETWORK_ERROR.lines);
  }

  return showMultiline(LOGIN_COPY.UNKNOWN_ERROR.lines);
}

/** Optional rate-limit progress while retries are in flight. */
export function showSignupRateLimitProgressToast(
  attempt: number,
  maxAttempts: number
) {
  return showMultiline(
    [
      "High traffic detected.",
      "Your account request is being processed.",
      `Please keep this page open. (Attempt ${attempt} of ${maxAttempts})`,
    ],
    { variant: "info", duration: 4000 }
  );
}
