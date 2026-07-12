# backend/core/signup_logging.py
"""Structured signup logging helpers (observability only — no business logic)."""

from __future__ import annotations

import hashlib
import json
import logging
import os
import time
from datetime import datetime, timezone
from typing import Any, Optional

from core.request_context import get_request_id

logger = logging.getLogger("mha.signup")

SIGNUP_SLOW_MS = float(os.getenv("SIGNUP_SLOW_THRESHOLD_MS", "1000"))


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
    """Emit one structured JSON signup log line."""
    payload: dict[str, Any] = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "event": event,
        "stage": stage,
        "request_id": get_request_id(),
        "route": route,
        "worker_id": _worker_id(),
        "service": "backend",
    }

    if duration_ms is not None:
        payload["duration_ms"] = round(duration_ms, 2)
    if http_status is not None:
        payload["http_status"] = http_status
    if user_id is not None:
        payload["user_id"] = user_id
    if auth_success is not None:
        payload["auth_success"] = auth_success
    if profile_success is not None:
        payload["profile_success"] = profile_success
    if exception_type is not None:
        payload["exception_type"] = exception_type
    if error_message is not None:
        payload["error_message"] = str(error_message)[:2000]
    if supabase_error is not None:
        payload["supabase_error"] = str(supabase_error)[:2000]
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


def extract_supabase_error(exc: BaseException) -> Optional[str]:
    parts = [str(exc)]
    for attr in ("message", "code", "status", "status_code"):
        val = getattr(exc, attr, None)
        if val is not None:
            parts.append(f"{attr}={val}")
    return "; ".join(parts) if parts else None
