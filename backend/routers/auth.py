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
)
from core.login_logging import (
    StageTimer as LoginStageTimer,
    classify_login_failure,
    extract_supabase_error as extract_login_supabase_error,
    log_login_event,
    safe_response_body,
    supabase_error_code,
    supabase_error_message,
)
from core.signup_queue import (
    QueuedSignupError,
    SignupQueueTimeout,
    run_signup_with_context,
    signup_queue_manager,
)
from core.auth_errors import (
    login_public_detail,
    queue_timeout_detail,
    signup_http_status,
    signup_public_detail,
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
            detail=queue_timeout_detail(),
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
        http_status = signup_http_status(cause)
        public_detail = signup_public_detail(cause)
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
            public_error_code=public_detail["code"],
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
            public_error_code=public_detail["code"],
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
            public_error_code=public_detail["code"],
            level="error",
        )
        # Same HTTP status as before; structured code for UX (no stack traces)
        raise HTTPException(
            status_code=http_status,
            detail=public_detail,
        )


# -------------------------------------------------
# LOGIN
# -------------------------------------------------
@router.post(
    "/login",
    response_model=LoginResponse,
)
def login(payload: LoginRequest, request: Request):
    # Re-bind correlation ID + client meta (observability only)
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

    total_timer = LoginStageTimer()
    email = payload.email

    log_login_event(
        "LOGIN_HTTP_RECEIVED",
        stage="BACKEND_RECEIVED",
        email=email,
        auth_success=False,
        profile_success=False,
    )

    validation_timer = LoginStageTimer()
    log_login_event(
        "LOGIN_VALIDATION_START",
        stage="VALIDATION",
        email=email,
        auth_success=False,
        profile_success=False,
    )
    # Pydantic already validated LoginRequest before this handler runs
    validation_ms = validation_timer.ms()
    log_login_event(
        "LOGIN_VALIDATION_SUCCESS",
        stage="VALIDATION",
        email=email,
        duration_ms=validation_ms,
        validation_duration_ms=round(validation_ms, 2),
        auth_success=False,
        profile_success=False,
    )

    try:
        result = AuthService.login(payload)
        duration_ms = total_timer.ms()
        log_login_event(
            "LOGIN_HTTP_RESPONSE",
            stage="HTTP_RESPONSE",
            email=email,
            duration_ms=duration_ms,
            total_login_duration_ms=round(duration_ms, 2),
            validation_duration_ms=round(validation_ms, 2),
            http_status=200,
            auth_success=True,
            # Presence flags only — tokens never logged
            access_token_returned=bool(result.get("access_token")),
            refresh_token_returned=bool(result.get("refresh_token")),
            session_returned=True,
        )
        return result
    except Exception as e:
        duration_ms = total_timer.ms()
        supabase_err = extract_login_supabase_error(e)
        failure_class = classify_login_failure(
            exc=e,
            supabase_error=supabase_err,
        )
        public_detail = login_public_detail(failure_class=failure_class)
        log_login_event(
            "LOGIN_EXCEPTION",
            stage="HTTP_RESPONSE",
            email=email,
            duration_ms=duration_ms,
            total_login_duration_ms=round(duration_ms, 2),
            validation_duration_ms=round(validation_ms, 2),
            http_status=401,
            auth_success=False,
            profile_success=False,
            exception_type=type(e).__name__,
            error_message=str(e),
            supabase_error=supabase_err,
            supabase_error_code=supabase_error_code(e, supabase_err),
            supabase_error_message=supabase_error_message(e, supabase_err),
            response_body=safe_response_body({"detail": public_detail}),
            stacktrace=supabase_err.get("traceback"),
            failure_class=failure_class,
            public_error_code=public_detail["code"],
            level="error",
        )
        log_login_event(
            "LOGIN_HTTP_RESPONSE",
            stage="HTTP_RESPONSE",
            email=email,
            duration_ms=duration_ms,
            total_login_duration_ms=round(duration_ms, 2),
            validation_duration_ms=round(validation_ms, 2),
            http_status=401,
            auth_success=False,
            profile_success=False,
            exception_type=type(e).__name__,
            error_message=str(e),
            supabase_error=supabase_err,
            supabase_error_code=supabase_error_code(e, supabase_err),
            supabase_error_message=supabase_error_message(e, supabase_err),
            response_body=safe_response_body({"detail": public_detail}),
            stacktrace=supabase_err.get("traceback"),
            failure_class=failure_class,
            public_error_code=public_detail["code"],
            level="error",
        )
        # Same HTTP 401; structured code for UX (message unchanged; no stack traces)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=public_detail,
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
