# backend/routers/auth.py

from fastapi import APIRouter, HTTPException, status, Depends

from schemas.auth import (
    SignupRequest,
    SignupResponse,
    LoginRequest,
    LoginResponse,
    ResetPasswordRequest,
    ResetPasswordResponse,
)
from services.auth_service import AuthService
from core.auth_dependencies import require_auth

router = APIRouter(prefix="/auth", tags=["Auth"])


# -------------------------------------------------
# SIGNUP
# -------------------------------------------------
@router.post(
    "/signup",
    response_model=SignupResponse,
    status_code=status.HTTP_201_CREATED,
)
def signup(payload: SignupRequest):
    try:
        result = AuthService.signup(payload)
        return {
            "user_id": result["user_id"],
            "email": result["email"],
            "message": "Signup successful. Please verify your email.",
        }
    except Exception as e:
        raise HTTPException(
            status_code=400,
            detail=str(e),
        )


# -------------------------------------------------
# LOGIN
# -------------------------------------------------
@router.post(
    "/login",
    response_model=LoginResponse,
)
def login(payload: LoginRequest):
    try:
        return AuthService.login(payload)
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )


# -------------------------------------------------
# RESET PASSWORD
# -------------------------------------------------
@router.post(
    "/reset-password",
    response_model=ResetPasswordResponse,
)
def reset_password(payload: ResetPasswordRequest):
    try:
        AuthService.reset_password(payload.email)
        return {"message": "Password reset email sent"}
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to send reset email",
        )


# -------------------------------------------------
# GET CURRENT USER (/me)
# -------------------------------------------------
@router.get("/me")
def get_me(user: dict = Depends(require_auth)):
    """
    Protected endpoint.
    Swagger Authorize value:
    Bearer <access_token>
    """
    return user
