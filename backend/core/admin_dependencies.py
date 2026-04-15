# backend/core/admin_dependencies.py

import os
from fastapi import Depends, HTTPException, status
from core.auth_dependencies import require_auth


def _get_admin_emails() -> list[str]:
    """
    Read admin emails from environment variable.
    Format: comma-separated list  e.g. "admin@mha.com,superadmin@mha.com"
    """
    raw = os.getenv("ADMIN_EMAILS", "")
    return [e.strip().lower() for e in raw.split(",") if e.strip()]


def require_admin(user: dict = Depends(require_auth)) -> dict:
    """
    Dependency that ensures the authenticated user is an admin.
    Raises 403 if not.
    """
    admin_emails = _get_admin_emails()
    if not admin_emails:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No admin accounts configured",
        )

    if user.get("email", "").lower() not in admin_emails:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )

    return user
