# backend/routers/auth.py

import asyncio
from typing import Optional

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
    set_client_meta,
    set_request_id,
)
from core.signup_logging import (
    StageTimer,
    classify_signup_error,
    extract_supabase_error,
    log_signup_event,
    signup_error_http_status,
)
from core.signup_queue import (
    QueuedSignupError,
    SignupQueueTimeout,
    run_signup_with_context,
    signup_queue_manager,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


async def _run_signup(payload: SignupRequest, request_id: Optional[str]) -> dict:
    """Single signup execution path — queue when enabled, else direct AuthService."""
    if signup_queue_manager.enabled:
        return await signup_queue_manager.submit(payload, request_id)
    return await asyncio.to_thread(run_signup_with_context, payload, request_id)


# -------------------------------------------------
# SIGNUP
# -------------------------------------------------
@router.post(
    "/signup",
    response_model=SignupResponse,
    status_code=status.HTTP_201_CREATED,
)
async def signup(payload: SignupRequest, request: Request):
    # Re-bind correlation ID + client meta for worker / thread (observability only)
    rid = getattr(request.state, "request_id", None) or request.headers.get("X-Request-ID")
    if rid:
        set_request_id(rid)

    forwarded = request.headers.get("x-forwarded-for")
    client_ip = (
        (forwarded.split(",")[0].strip() if forwarded else None)
        or request.headers.get("x-real-ip")
        or (request.client.host if request.client else None)
    )
    set_client_meta(
        client_ip=client_ip,
        user_agent=request.headers.get("user-agent"),
    )

    total_timer = StageTimer()
    email = payload.email

    log_signup_event(
        "SIGNUP_RECEIVED",
        stage="BACKEND_RECEIVED",
        email=email,
        auth_success=False,
        profile_success=False,
    )

    validation_timer = StageTimer()
    log_signup_event(
        "VALIDATION_START",
        stage="VALIDATION",
        email=email,
        auth_success=False,
        profile_success=False,
    )
    # Pydantic already validated SignupRequest before this handler runs
    log_signup_event(
        "VALIDATION_END",
        stage="VALIDATION",
        email=email,
        duration_ms=validation_timer.ms(),
        auth_success=False,
        profile_success=False,
    )

    try:
        result = await _run_signup(payload, rid)
        duration_ms = total_timer.ms()
        log_signup_event(
            "SIGNUP_RESPONSE",
            stage="HTTP_RESPONSE",
            email=email,
            user_id=result["user_id"],
            duration_ms=duration_ms,
            http_status=201,
            auth_success=True,
            profile_success=True,
        )
        log_signup_event(
            "SIGNUP_TOTAL_DURATION",
            stage="TOTAL",
            email=email,
            user_id=result["user_id"],
            duration_ms=duration_ms,
            total_duration_ms=round(duration_ms, 2),
            http_status=201,
            auth_success=True,
            profile_success=True,
        )
        return {
            "user_id": result["user_id"],
            "email": result["email"],
            "message": "Signup successful. Please verify your email.",
        }
    except SignupQueueTimeout:
        duration_ms = total_timer.ms()
        log_signup_event(
            "QUEUE_TIMEOUT",
            stage="QUEUE",
            email=email,
            duration_ms=duration_ms,
            http_status=503,
            auth_success=False,
            profile_success=False,
            level="error",
        )
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Server temporarily busy. Please try again.",
        )
    except Exception as e:
        duration_ms = total_timer.ms()
        if isinstance(e, QueuedSignupError):
            cause = e.cause
            auth_ok = e.auth_success
            profile_ok = e.profile_success
            user_id = e.user_id
        else:
            cause = e
            auth_ok = get_signup_auth_success()
            profile_ok = get_signup_profile_success()
            user_id = get_signup_user_id()

        supabase_err = extract_supabase_error(cause)
        http_status = signup_error_http_status(cause)
        log_signup_event(
            "SIGNUP_EXCEPTION",
            stage="HTTP_RESPONSE",
            email=email,
            user_id=user_id,
            duration_ms=duration_ms,
            http_status=http_status,
            auth_success=auth_ok,
            profile_success=profile_ok,
            exception_type=type(cause).__name__,
            error_message=str(cause),
            supabase_error=supabase_err,
            error_class=classify_signup_error(cause, auth_success=auth_ok),
            level="error",
        )
        log_signup_event(
            "SIGNUP_RESPONSE",
            stage="HTTP_RESPONSE",
            email=email,
            user_id=user_id,
            duration_ms=duration_ms,
            http_status=http_status,
            auth_success=auth_ok,
            profile_success=profile_ok,
            exception_type=type(cause).__name__,
            error_message=str(cause),
            supabase_error=supabase_err,
            error_class=classify_signup_error(cause, auth_success=auth_ok),
            level="error",
        )
        log_signup_event(
            "SIGNUP_TOTAL_DURATION",
            stage="TOTAL",
            email=email,
            user_id=user_id,
            duration_ms=duration_ms,
            total_duration_ms=round(duration_ms, 2),
            http_status=http_status,
            auth_success=auth_ok,
            profile_success=profile_ok,
            level="error",
        )
        # Preserve accurate status (429 for rate limit); detail remains a string
        raise HTTPException(
            status_code=http_status,
            detail=str(cause),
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
