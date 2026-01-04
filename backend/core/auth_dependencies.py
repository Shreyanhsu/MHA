# backend/core/auth_dependencies.py

from fastapi import Depends, HTTPException, status
from core.security import get_bearer_token
from services.auth_service import AuthService


def require_auth(token: str = Depends(get_bearer_token)) -> dict:
    """
    Dependency that:
    - Extracts Bearer token
    - Validates via Supabase
    - Returns user context
    """
    try:
        user = AuthService.get_current_user(token)
        return user
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token",
        )
