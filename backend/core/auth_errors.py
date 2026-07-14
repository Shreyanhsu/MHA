# backend/core/auth_errors.py
"""Public authentication error shaping for UX (HTTP status + code only).

Does not change authentication or business logic — only how errors are
presented to clients. Never includes stack traces.
"""

from __future__ import annotations

from typing import Any

from core.signup_logging import is_supabase_rate_limit_error, signup_error_http_status


def _msg(exc: BaseException) -> str:
    return str(exc).lower()


def is_user_already_exists_error(exc: BaseException) -> bool:
    text = _msg(exc)
    return any(
        s in text
        for s in (
            "already registered",
            "user already exists",
            "user_already_exists",
            "email_exists",
            "already been registered",
        )
    )


def signup_error_code(exc: BaseException) -> str:
    """Map a signup exception to a stable public error code (logs-compatible)."""
    if is_supabase_rate_limit_error(exc):
        return "RATE_LIMIT"
    if is_user_already_exists_error(exc):
        return "USER_ALREADY_EXISTS"
    text = _msg(exc)
    if "timeout" in text or "timed out" in text:
        return "QUEUE_TIMEOUT" if "queue" in text else "UNKNOWN_ERROR"
    if "network" in text or "connection" in text:
        return "NETWORK_ERROR"
    return "UNKNOWN_ERROR"


def signup_public_detail(exc: BaseException) -> dict[str, str]:
    """Safe structured detail for signup failures — no stack traces."""
    code = signup_error_code(exc)
    messages = {
        "USER_ALREADY_EXISTS": "User already registered",
        "RATE_LIMIT": "Server temporarily busy. Please try again.",
        "QUEUE_TIMEOUT": "Server temporarily busy. Please try again.",
        "NETWORK_ERROR": "Unable to reach the authentication service.",
        "UNKNOWN_ERROR": "Unable to create account. Please try again.",
    }
    return {"code": code, "message": messages.get(code, messages["UNKNOWN_ERROR"])}


def signup_http_status(exc: BaseException) -> int:
    """Preserve existing HTTP status mapping for signup errors."""
    return signup_error_http_status(exc)


def queue_timeout_detail() -> dict[str, str]:
    return {
        "code": "QUEUE_TIMEOUT",
        "message": "Server temporarily busy. Please try again.",
    }


def login_public_detail(*, failure_class: str | None = None) -> dict[str, str]:
    """
    Safe structured detail for login failures.

    Authentication behaviour unchanged: always paired with HTTP 401.
    USER_NOT_FOUND only when diagnostics explicitly classify it;
    otherwise INVALID_CREDENTIALS (Supabase collapses both cases).
    """
    if failure_class == "LOGIN_USER_NOT_FOUND":
        return {
            "code": "USER_NOT_FOUND",
            "message": "Invalid email or password",
        }
    return {
        "code": "INVALID_CREDENTIALS",
        "message": "Invalid email or password",
    }


def validation_detail(errors: Any = None) -> dict[str, Any]:
    """Structured validation failure (keeps FastAPI 422 semantics via handler)."""
    payload: dict[str, Any] = {
        "code": "VALIDATION_ERROR",
        "message": "Please complete all required fields correctly.",
    }
    if errors is not None:
        payload["errors"] = errors
    return payload
