# backend/core/request_context.py
"""Request-scoped context for correlation IDs (observability only)."""

from contextvars import ContextVar
from typing import Optional

_request_id: ContextVar[Optional[str]] = ContextVar("request_id", default=None)
_signup_auth_success: ContextVar[bool] = ContextVar("signup_auth_success", default=False)
_signup_profile_success: ContextVar[bool] = ContextVar("signup_profile_success", default=False)
_signup_user_id: ContextVar[Optional[str]] = ContextVar("signup_user_id", default=None)
_client_ip: ContextVar[Optional[str]] = ContextVar("client_ip", default=None)
_user_agent: ContextVar[Optional[str]] = ContextVar("user_agent", default=None)


def set_request_id(request_id: str) -> None:
    _request_id.set(request_id)


def get_request_id() -> Optional[str]:
    return _request_id.get()


def set_client_meta(*, client_ip: Optional[str] = None, user_agent: Optional[str] = None) -> None:
    if client_ip is not None:
        _client_ip.set(client_ip)
    if user_agent is not None:
        _user_agent.set(user_agent)


def get_client_ip() -> Optional[str]:
    return _client_ip.get()


def get_user_agent() -> Optional[str]:
    return _user_agent.get()


def clear_request_id() -> None:
    _request_id.set(None)
    _signup_auth_success.set(False)
    _signup_profile_success.set(False)
    _signup_user_id.set(None)
    _client_ip.set(None)
    _user_agent.set(None)


def set_signup_auth_success(user_id: Optional[str] = None) -> None:
    _signup_auth_success.set(True)
    if user_id is not None:
        _signup_user_id.set(user_id)


def set_signup_profile_success() -> None:
    _signup_profile_success.set(True)


def get_signup_auth_success() -> bool:
    return _signup_auth_success.get()


def get_signup_profile_success() -> bool:
    return _signup_profile_success.get()


def get_signup_user_id() -> Optional[str]:
    return _signup_user_id.get()
