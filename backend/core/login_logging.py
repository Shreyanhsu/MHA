# backend/core/login_logging.py
"""Structured login logging helpers (observability only — no business logic)."""

from __future__ import annotations

import re
from typing import Any, Optional

from core.signup_logging import (
    StageTimer,
    extract_supabase_error,
    log_signup_event,
    mask_email,
    hash_email,
)

LOGIN_ROUTE = "/api/v1/auth/login"

# Re-export helpers used by login instrumentation
__all__ = [
    "LOGIN_ROUTE",
    "StageTimer",
    "classify_login_failure",
    "extract_supabase_error",
    "hash_email",
    "log_login_event",
    "mask_email",
    "safe_response_body",
    "supabase_error_code",
    "supabase_error_message",
]


def log_login_event(
    event: str,
    *,
    stage: str,
    duration_ms: Optional[float] = None,
    http_status: Optional[int] = None,
    user_id: Optional[str] = None,
    auth_success: Optional[bool] = None,
    profile_success: Optional[bool] = None,
    exception_type: Optional[str] = None,
    error_message: Optional[str] = None,
    supabase_error: Optional[Any] = None,
    email: Optional[str] = None,
    level: str = "info",
    **extra: Any,
) -> None:
    """Emit one structured JSON login log line via the shared signup logger."""
    log_signup_event(
        event,
        stage=stage,
        duration_ms=duration_ms,
        http_status=http_status,
        user_id=user_id,
        auth_success=auth_success if auth_success is not None else False,
        profile_success=profile_success if profile_success is not None else False,
        exception_type=exception_type,
        error_message=error_message,
        supabase_error=supabase_error,
        email=email,
        route=LOGIN_ROUTE,
        level=level,
        **extra,
    )


def safe_response_body(body: Any) -> Any:
    """Return a log-safe copy of a response/error body (never tokens/passwords)."""
    if body is None:
        return None
    if isinstance(body, str):
        return _redact_secrets_in_text(body)
    if isinstance(body, dict):
        return {
            k: ("[REDACTED]" if _is_secret_key(k) else safe_response_body(v))
            for k, v in body.items()
        }
    if isinstance(body, (list, tuple)):
        return [safe_response_body(v) for v in body]
    if isinstance(body, (int, float, bool)):
        return body
    text = str(body)
    return _redact_secrets_in_text(text)


_SECRET_KEY_RE = re.compile(
    r"^(password|passwd|secret|token|access_token|refresh_token|authorization|api_key|apikey)$",
    re.IGNORECASE,
)
_JWTish_RE = re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}")


def _is_secret_key(key: Any) -> bool:
    return bool(_SECRET_KEY_RE.search(str(key)))


def _redact_secrets_in_text(text: str) -> str:
    return _JWTish_RE.sub("[REDACTED_JWT]", text)


def supabase_error_code(exc: BaseException | None, supabase_error: Any = None) -> Optional[str]:
    if exc is not None:
        for attr in ("code", "error_code"):
            val = getattr(exc, attr, None)
            if val is not None:
                return str(val)
    if isinstance(supabase_error, dict):
        for key in ("code", "error_code", "error"):
            if supabase_error.get(key) is not None:
                return str(supabase_error.get(key))
        nested = supabase_error.get("json") or supabase_error.get("body")
        if isinstance(nested, dict):
            for key in ("code", "error_code", "error"):
                if nested.get(key) is not None:
                    return str(nested.get(key))
    return None


def supabase_error_message(
    exc: BaseException | None, supabase_error: Any = None
) -> Optional[str]:
    if isinstance(supabase_error, dict):
        for key in ("message", "msg", "error_description"):
            if supabase_error.get(key):
                return str(supabase_error.get(key))
    if exc is not None:
        return str(exc)
    return None


def classify_login_failure(
    *,
    exc: BaseException | None = None,
    supabase_error: Any = None,
    auth_user_found: Optional[bool] = None,
    session_returned: Optional[bool] = None,
    access_token_returned: Optional[bool] = None,
    refresh_token_returned: Optional[bool] = None,
    user_object_returned: Optional[bool] = None,
    profile_lookup_executed: Optional[bool] = None,
    profile_existed: Optional[bool] = None,
) -> str:
    """Internal diagnostic class only — never exposed in API responses."""
    code = (supabase_error_code(exc, supabase_error) or "").lower()
    msg = (
        supabase_error_message(exc, supabase_error) or (str(exc) if exc else "") or ""
    ).lower()

    # Auth credential / identity errors take precedence over session shape
    if (
        "user not found" in msg
        or "email not found" in msg
        or code in ("user_not_found", "user_notfound")
    ):
        return "LOGIN_USER_NOT_FOUND"

    if (
        "invalid login credentials" in msg
        or "invalid password" in msg
        or "wrong password" in msg
        or "invalid_credentials" in code
        or code == "invalid_grant"
        or "invalid email or password" in msg
    ):
        # Supabase collapses unknown-email into invalid_credentials.
        if auth_user_found is False and "user not found" in msg:
            return "LOGIN_USER_NOT_FOUND"
        return "LOGIN_INVALID_PASSWORD"

    # Profile diagnostics (only when lookup actually ran)
    if profile_lookup_executed is True and profile_existed is False:
        return "LOGIN_PROFILE_NOT_FOUND"

    # Token / session shape failures (post-auth response incomplete)
    if session_returned is False:
        return "LOGIN_SESSION_NOT_CREATED"
    if session_returned is True and (
        access_token_returned is False or refresh_token_returned is False
    ):
        return "LOGIN_TOKEN_MISSING"

    if auth_user_found is False:
        return "LOGIN_USER_NOT_FOUND"

    return "LOGIN_UNKNOWN"
