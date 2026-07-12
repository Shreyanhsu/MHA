# backend/core/signup_logging.py
"""Structured signup logging helpers (observability only — no business logic)."""

from __future__ import annotations

import hashlib
import json
import logging
import os
import time
import traceback
from datetime import datetime, timezone
from typing import Any, Optional

from core.request_context import (
    get_client_ip,
    get_request_id,
    get_signup_auth_success,
    get_signup_profile_success,
    get_user_agent,
)

logger = logging.getLogger("mha.signup")

SIGNUP_SLOW_MS = float(os.getenv("SIGNUP_SLOW_THRESHOLD_MS", "1000"))

# Auth signup rate-limit retry (seconds after attempt 1 / 2 / 3 failures)
SIGNUP_RATE_LIMIT_MAX_ATTEMPTS = 3
SIGNUP_RATE_LIMIT_DELAYS_SEC = (1, 2, 4)


def _exception_code(exc: BaseException) -> Optional[str]:
    for attr in ("code", "error_code"):
        val = getattr(exc, attr, None)
        if val is not None:
            return str(val)
    # Nested dict-like bodies
    for attr in ("json", "body"):
        val = getattr(exc, attr, None)
        if val is None:
            continue
        try:
            if callable(val):
                val = val()
        except Exception:
            continue
        if isinstance(val, dict):
            for key in ("code", "error_code", "error"):
                if val.get(key) is not None:
                    return str(val.get(key))
    return None


def _exception_http_status(exc: BaseException) -> Optional[int]:
    for attr in ("status", "status_code"):
        val = getattr(exc, attr, None)
        if isinstance(val, int):
            return val
        if isinstance(val, str) and val.isdigit():
            return int(val)
    return None


def is_supabase_rate_limit_error(exc: BaseException) -> bool:
    """True only for transient Supabase Auth rate limits — never for validation/dupes."""
    msg_l = str(exc).lower()
    code = (_exception_code(exc) or "").lower()
    http_status = _exception_http_status(exc)

    # Never retry these
    if any(
        s in msg_l
        for s in (
            "already registered",
            "already been registered",
            "user already exists",
            "email address is invalid",
            "invalid email",
            "weak password",
            "password should",
            "invalid password",
            "signup requires a valid password",
        )
    ):
        return False

    if http_status == 429:
        return True
    if code in ("over_request_rate_limit", "429"):
        return True
    if "request rate limit reached" in msg_l:
        return True
    if "over_request_rate_limit" in msg_l:
        return True
    return False


def signup_error_http_status(exc: BaseException) -> int:
    """Map signup exceptions to the most accurate HTTP status."""
    if is_supabase_rate_limit_error(exc):
        return 429
    status = _exception_http_status(exc)
    if status is not None and 400 <= status <= 599:
        return status
    return 400


def mask_email(email: Optional[str]) -> Optional[str]:
    if not email or "@" not in email:
        return None
    local, _, domain = email.partition("@")
    if not local:
        return f"***@{domain}"
    return f"{local[0]}***@{domain}"


def hash_email(email: Optional[str]) -> Optional[str]:
    if not email:
        return None
    return hashlib.sha256(email.strip().lower().encode("utf-8")).hexdigest()


def _worker_id() -> str:
    return str(os.getpid())


def get_render_instance_info() -> dict[str, str]:
    """Return Render instance metadata only when env vars are actually set."""
    info: dict[str, str] = {}
    for key in (
        "RENDER_INSTANCE_ID",
        "RENDER_SERVICE_ID",
        "RENDER_SERVICE_NAME",
        "RENDER_GIT_COMMIT",
        "RENDER_EXTERNAL_URL",
    ):
        value = os.getenv(key)
        if value:
            info[key.lower()] = value
    return info


def log_signup_event(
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
    route: str = "/api/v1/auth/signup",
    profile_op: Optional[str] = None,
    exists: Optional[bool] = None,
    has_session: Optional[bool] = None,
    level: str = "info",
    **extra: Any,
) -> None:
    """Emit one structured JSON signup log line.

    Every line includes request_id, timestamp, worker_id, duration,
    http_status, user_agent, client_ip, auth_success, profile_success.
    Exception / Supabase payloads are never truncated.
    """
    payload: dict[str, Any] = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "event": event,
        "stage": stage,
        "request_id": get_request_id(),
        "route": route,
        "worker_id": _worker_id(),
        "service": "backend",
        "duration_ms": round(duration_ms, 2) if duration_ms is not None else None,
        "http_status": http_status,
        "user_agent": get_user_agent(),
        "client_ip": get_client_ip(),
        "auth_success": (
            auth_success if auth_success is not None else get_signup_auth_success()
        ),
        "profile_success": (
            profile_success
            if profile_success is not None
            else get_signup_profile_success()
        ),
    }

    # Include Render instance fields only when present (never invent values)
    payload.update(get_render_instance_info())

    if user_id is not None:
        payload["user_id"] = user_id
    if exception_type is not None:
        payload["exception_class"] = exception_type
        payload["exception_type"] = exception_type
    if error_message is not None:
        # Do not shorten — capture complete exception text
        payload["error_message"] = str(error_message)
    if supabase_error is not None:
        payload["supabase_error"] = supabase_error
    if email is not None:
        payload["email_mask"] = mask_email(email)
        payload["email_hash"] = hash_email(email)
    if profile_op is not None:
        payload["profile_op"] = profile_op
    if exists is not None:
        payload["exists"] = exists
    if has_session is not None:
        payload["has_session"] = has_session

    for key, value in extra.items():
        if value is not None:
            payload[key] = value

    line = json.dumps(payload, default=str)
    log_fn = getattr(logger, level, logger.info)
    log_fn(line)


def classify_signup_error(exc: BaseException, *, auth_success: bool) -> str:
    """Internal diagnostic class only — does not affect API responses."""
    msg = str(exc).lower()
    status = getattr(exc, "status", None) or getattr(exc, "status_code", None)

    if status == 429 or "rate limit" in msg or "over_request_rate" in msg:
        return "RATE_LIMIT"
    if "timeout" in msg or "timed out" in msg:
        return "TIMEOUT"
    if not auth_success:
        return "AUTH_ERROR"
    if "duplicate" in msg or "unique" in msg or "already exists" in msg:
        return "PROFILE_INSERT_ERROR"
    return "SUPABASE_ERROR" if "supabase" in type(exc).__module__.lower() else "UNKNOWN"


class StageTimer:
    """Simple wall-clock timer for stage durations."""

    def __init__(self) -> None:
        self._start = time.perf_counter()

    def ms(self) -> float:
        return (time.perf_counter() - self._start) * 1000.0


def extract_supabase_error(exc: BaseException) -> dict[str, Any]:
    """Capture complete Supabase / exception diagnostics — never truncated."""
    payload: dict[str, Any] = {
        "exception_class": type(exc).__name__,
        "message": str(exc),
        "traceback": "".join(
            traceback.format_exception(type(exc), exc, exc.__traceback__)
        ),
    }
    for attr in (
        "code",
        "error",
        "error_code",
        "message",
        "msg",
        "status",
        "status_code",
        "details",
        "hint",
        "args",
    ):
        val = getattr(exc, attr, None)
        if val is not None:
            payload[attr] = val if attr != "args" else list(val)

    # Nested dict-like bodies from httpx / gotrue clients
    for attr in ("json", "body", "response"):
        val = getattr(exc, attr, None)
        if val is None:
            continue
        try:
            if callable(val):
                val = val()
        except Exception:
            continue
        if hasattr(val, "json") and callable(val.json):
            try:
                payload[f"{attr}_json"] = val.json()
            except Exception:
                payload[f"{attr}_repr"] = repr(val)
        else:
            payload[attr] = val

    return payload
