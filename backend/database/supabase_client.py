# backend/database/supabase_client.py

import os
from typing import Optional

from supabase import create_client, Client
from dotenv import load_dotenv

# ALWAYS load env here (safe even if called multiple times)
load_dotenv()

_anon_client: Optional[Client] = None
_admin_client: Optional[Client] = None


def _get_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"{name} not set")
    return value


def get_supabase_anon() -> Client:
    """
    Public anon client (signup, login, reset password, token validation).
    Cached at module level — same API behaviour, avoids re-init per request.
    """
    global _anon_client
    if _anon_client is None:
        _anon_client = create_client(
            _get_env("SUPABASE_URL"),
            _get_env("SUPABASE_ANON_KEY"),
        )
    return _anon_client


def get_supabase_admin() -> Client:
    """
    Service role client (admin-only operations).
    Cached at module level — same API behaviour, avoids re-init per request.
    """
    global _admin_client
    if _admin_client is None:
        _admin_client = create_client(
            _get_env("SUPABASE_URL"),
            _get_env("SUPABASE_SERVICE_ROLE_KEY"),
        )
    return _admin_client
