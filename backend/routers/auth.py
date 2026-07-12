# backend/routers/auth.py

from fastapi import APIRouter, HTTPException, Request, status, Depends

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
from core.request_context import (
    get_signup_auth_success,
    get_signup_profile_success,
    get_signup_user_id,
    set_request_id,
)
from core.signup_logging import (
    StageTimer,
    classify_signup_error,
    log_signup_event,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


# -------------------------------------------------
# SIGNUP
# -------------------------------------------------
@router.post(
    "/signup",
    response_model=SignupResponse,
    status_code=status.HTTP_201_CREATED,
)
def signup(payload: SignupRequest, request: Request):
    # Re-bind correlation ID for threadpool worker (observability only)
    rid = getattr(request.state, "request_id", None) or request.headers.get("X-Request-ID")
    if rid:
        set_request_id(rid)

    total_timer = StageTimer()
    email = payload.email

    log_signup_event(
        "SIGNUP_BACKEND_RECEIVED",
        stage="BACKEND_RECEIVED",
        email=email,
        auth_success=False,
        profile_success=False,
    )

    # Pydantic already validated SignupRequest → log validation passed
    log_signup_event(
        "SIGNUP_VALIDATION_PASSED",
        stage="VALIDATION",
        email=email,
        auth_success=False,
        profile_success=False,
    )

    try:
        result = AuthService.signup(payload)
        duration_ms = total_timer.ms()
        log_signup_event(
            "SIGNUP_HTTP_RESPONSE",
            stage="HTTP_RESPONSE",
            email=email,
            user_id=result["user_id"],
            duration_ms=duration_ms,
            http_status=201,
            auth_success=True,
            profile_success=True,
        )
        return {
            "user_id": result["user_id"],
            "email": result["email"],
            "message": "Signup successful. Please verify your email.",
        }
    except Exception as e:
        duration_ms = total_timer.ms()
        auth_ok = get_signup_auth_success()
        profile_ok = get_signup_profile_success()
        log_signup_event(
            "SIGNUP_HTTP_RESPONSE",
            stage="HTTP_RESPONSE",
            email=email,
            user_id=get_signup_user_id(),
            duration_ms=duration_ms,
            http_status=400,
            auth_success=auth_ok,
            profile_success=profile_ok,
            exception_type=type(e).__name__,
            error_message=str(e),
            error_class=classify_signup_error(e, auth_success=auth_ok),
            level="error",
        )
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
