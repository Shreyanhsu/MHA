# backend/core/supabase_retry.py
"""Reusable transient-error retry for Supabase / httpx calls (reliability only)."""

from __future__ import annotations

import random
import time
from typing import Any, Callable, Optional, TypeVar

from core.signup_logging import (
    StageTimer,
    _exception_code,
    _exception_http_status,
    extract_supabase_error,
    log_signup_event,
)

T = TypeVar("T")

# Maximum attempts (includes the first try)
MAX_ATTEMPTS = 4
BASE_DELAYS_SEC = (1.0, 2.0, 4.0, 8.0)
JITTER_FRACTION = 0.20

_NON_RETRYABLE_SUBSTRINGS = (
    "already registered",
    "already been registered",
    "user already exists",
    "email address is invalid",
    "invalid email",
    "weak password",
    "password should",
    "invalid password",
    "signup requires a valid password",
    "permission denied",
    "not authorized",
    "jwt",
    "row-level security",
    "violates check constraint",
    "invalid input",
    "validation",
)

_TRANSIENT_TYPE_NAMES = (
    "remoteprotocolerror",
    "readtimeout",
    "connecttimeout",
    "writetimeout",
    "pooltimeout",
    "connecterror",
    "networkerror",
    "connectionterminated",
    "protocolerror",
)


def is_non_retryable_error(exc: BaseException) -> bool:
    msg_l = str(exc).lower()
    return any(s in msg_l for s in _NON_RETRYABLE_SUBSTRINGS)


def is_rate_limit_error(exc: BaseException) -> bool:
    if is_non_retryable_error(exc):
        return False
    msg_l = str(exc).lower()
    code = (_exception_code(exc) or "").lower()
    http_status = _exception_http_status(exc)
    if http_status == 429:
        return True
    if code in ("over_request_rate_limit", "429"):
        return True
    if "request rate limit reached" in msg_l:
        return True
    if "over_request_rate_limit" in msg_l:
        return True
    return False


def is_transient_network_error(exc: BaseException) -> bool:
    """RemoteProtocolError / ConnectionTerminated / timeouts / disconnects."""
    if is_non_retryable_error(exc):
        return False
    if is_rate_limit_error(exc):
        return False

    type_name = type(exc).__name__.lower()
    module = (type(exc).__module__ or "").lower()
    msg_l = str(exc).lower()

    if type_name in _TRANSIENT_TYPE_NAMES:
        return True
    if any(t in type_name for t in ("timeout", "disconnect", "protocol")):
        if "httpx" in module or "httpcore" in module or "supabase" in module:
            return True
    if "server disconnected" in msg_l:
        return True
    if "connectionterminated" in msg_l or "connection terminated" in msg_l:
        return True
    if "remoteprotocolerror" in msg_l:
        return True
    if "read timeout" in msg_l or "connect timeout" in msg_l:
        return True
    if "connection reset" in msg_l or "connection aborted" in msg_l:
        return True
    if "temporarily unavailable" in msg_l:
        return True
    return False


def is_transient_supabase_error(exc: BaseException) -> bool:
    """True only for retryable transient failures."""
    if is_non_retryable_error(exc):
        return False
    return is_rate_limit_error(exc) or is_transient_network_error(exc)


def classify_transient_error(exc: BaseException) -> str:
    if is_rate_limit_error(exc):
        return "RATE_LIMIT"
    if is_transient_network_error(exc):
        name = type(exc).__name__
        msg_l = str(exc).lower()
        if "timeout" in name.lower() or "timeout" in msg_l:
            return "TIMEOUT"
        if "disconnect" in msg_l or "terminated" in msg_l:
            return "DISCONNECT"
        return "NETWORK"
    return "UNKNOWN"


def extract_retry_after_seconds(exc: BaseException) -> Optional[float]:
    """Read Retry-After from exception / nested response when present."""
    candidates: list[Any] = []

    for attr in ("retry_after", "Retry-After", "retry_after_seconds"):
        val = getattr(exc, attr, None)
        if val is not None:
            candidates.append(val)

    response = getattr(exc, "response", None)
    if response is not None:
        headers = getattr(response, "headers", None)
        if headers is not None:
            try:
                candidates.append(headers.get("Retry-After") or headers.get("retry-after"))
            except Exception:
                pass

    for attr in ("json", "body"):
        val = getattr(exc, attr, None)
        if val is None:
            continue
        try:
            if callable(val):
                val = val()
        except Exception:
            continue
        if isinstance(val, dict) and val.get("retry_after") is not None:
            candidates.append(val.get("retry_after"))

    for raw in candidates:
        if raw is None:
            continue
        try:
            seconds = float(raw)
            if seconds >= 0:
                return seconds
        except (TypeError, ValueError):
            continue
    return None


def compute_delay_seconds(attempt: int, exc: BaseException) -> float:
    """
    attempt is 1-based failure count (delay after that failed attempt).
    Prefer Retry-After; else exponential base with ±20% jitter.
    """
    retry_after = extract_retry_after_seconds(exc)
    if retry_after is not None:
        base = retry_after
    else:
        idx = min(max(attempt - 1, 0), len(BASE_DELAYS_SEC) - 1)
        base = BASE_DELAYS_SEC[idx]

    jitter = base * JITTER_FRACTION
    return max(0.0, base + random.uniform(-jitter, jitter))


def with_supabase_retry(
    fn: Callable[[], T],
    *,
    operation: str,
    email: Optional[str] = None,
    user_id: Optional[str] = None,
    auth_success: Optional[bool] = None,
    profile_success: Optional[bool] = None,
    max_attempts: int = MAX_ATTEMPTS,
) -> T:
    """
    Execute fn with retries on transient Supabase/httpx failures only.

    Does not alter successful return values. Raises the last exception if
    retries are exhausted or the error is non-retryable.
    """
    timer = StageTimer()
    last_exc: Optional[BaseException] = None
    retry_loop_started = False

    for attempt in range(1, max_attempts + 1):
        try:
            result = fn()
            if attempt > 1:
                log_signup_event(
                    "RETRY_SUCCESS",
                    stage=operation,
                    email=email,
                    user_id=user_id,
                    auth_success=auth_success,
                    profile_success=profile_success,
                    attempt=attempt,
                    max_attempts=max_attempts,
                    operation=operation,
                    elapsed_ms=round(timer.ms(), 2),
                )
            return result
        except Exception as e:
            last_exc = e
            if not is_transient_supabase_error(e):
                raise

            error_class = classify_transient_error(e)
            retry_after = extract_retry_after_seconds(e)
            delay = compute_delay_seconds(attempt, e)

            if not retry_loop_started:
                retry_loop_started = True
                log_signup_event(
                    "RETRY_STARTED",
                    stage=operation,
                    email=email,
                    user_id=user_id,
                    auth_success=auth_success,
                    profile_success=profile_success,
                    attempt=attempt,
                    max_attempts=max_attempts,
                    operation=operation,
                    error_class=error_class,
                    exception_type=type(e).__name__,
                    error_message=str(e),
                    elapsed_ms=round(timer.ms(), 2),
                )

            log_signup_event(
                "RETRY_DELAY",
                stage=operation,
                email=email,
                user_id=user_id,
                auth_success=auth_success,
                profile_success=profile_success,
                attempt=attempt,
                max_attempts=max_attempts,
                operation=operation,
                retry_after=retry_after,
                delay_sec=round(delay, 3),
                error_class=error_class,
                exception_type=type(e).__name__,
                error_message=str(e),
                elapsed_ms=round(timer.ms(), 2),
                supabase_error=extract_supabase_error(e),
            )

            if attempt >= max_attempts:
                log_signup_event(
                    "RETRY_FAILED",
                    stage=operation,
                    email=email,
                    user_id=user_id,
                    auth_success=auth_success,
                    profile_success=profile_success,
                    attempt=attempt,
                    max_attempts=max_attempts,
                    operation=operation,
                    retry_after=retry_after,
                    error_class=error_class,
                    exception_type=type(e).__name__,
                    error_message=str(e),
                    elapsed_ms=round(timer.ms(), 2),
                    supabase_error=extract_supabase_error(e),
                    level="error",
                )
                raise

            time.sleep(delay)

    assert last_exc is not None
    raise last_exc
