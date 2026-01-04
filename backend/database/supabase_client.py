# backend/database/supabase_client.py

import os
from supabase import create_client, Client
from dotenv import load_dotenv

# ALWAYS load env here (safe even if called multiple times)
load_dotenv()


def _get_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RuntimeError(f"{name} not set")
    return value


def get_supabase_anon() -> Client:
    """
    Public anon client (signup, login, reset password, token validation)
    """
    return create_client(
        _get_env("SUPABASE_URL"),
        _get_env("SUPABASE_ANON_KEY"),
    )


def get_supabase_admin() -> Client:
    """
    Service role client (admin-only operations)
    """
    return create_client(
        _get_env("SUPABASE_URL"),
        _get_env("SUPABASE_SERVICE_ROLE_KEY"),
    )
