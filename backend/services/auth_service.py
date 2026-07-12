# backend/services/auth_service.py

import time
from typing import Optional

from database.supabase_client import (
    get_supabase_anon,
    get_supabase_admin,
)
from schemas.auth import SignupRequest, LoginRequest
from core.request_context import set_signup_auth_success, set_signup_profile_success
from core.signup_logging import (
    SIGNUP_RATE_LIMIT_DELAYS_SEC,
    SIGNUP_RATE_LIMIT_MAX_ATTEMPTS,
    SIGNUP_SLOW_MS,
    StageTimer,
    _exception_code,
    classify_signup_error,
    extract_supabase_error,
    is_supabase_rate_limit_error,
    log_signup_event,
)


class AuthService:

    # -------------------------------------------------
    # SIGNUP (AUTH + PROFILE UPSERT)
    # -------------------------------------------------
    @staticmethod
    def signup(data: SignupRequest) -> dict:
        total_timer = StageTimer()

        # Reuse module-level clients (same behaviour, less per-request init cost)
        anon = get_supabase_anon()
        admin = get_supabase_admin()

        # 1️⃣ Create or fetch auth user (retry only on Supabase Auth rate limit)
        log_signup_event(
            "SUPABASE_AUTH_START",
            stage="AUTH",
            email=data.email,
            auth_success=False,
            profile_success=False,
        )
        auth_timer = StageTimer()
        auth_res = None
        last_auth_error: Optional[Exception] = None

        for attempt in range(1, SIGNUP_RATE_LIMIT_MAX_ATTEMPTS + 1):
            try:
                auth_res = anon.auth.sign_up({
                    "email": data.email,
                    "password": data.password,
                })
                if attempt > 1:
                    log_signup_event(
                        "SIGNUP_RETRY_SUCCESS",
                        stage="AUTH_RETRY",
                        email=data.email,
                        auth_success=False,
                        profile_success=False,
                        attempt=attempt,
                        max_attempts=SIGNUP_RATE_LIMIT_MAX_ATTEMPTS,
                    )
                last_auth_error = None
                break
            except Exception as e:
                last_auth_error = e
                if not is_supabase_rate_limit_error(e):
                    log_signup_event(
                        "SUPABASE_AUTH_FAIL",
                        stage="AUTH",
                        email=data.email,
                        duration_ms=auth_timer.ms(),
                        auth_success=False,
                        profile_success=False,
                        exception_type=type(e).__name__,
                        error_message=str(e),
                        supabase_error=extract_supabase_error(e),
                        error_class=classify_signup_error(e, auth_success=False),
                        level="error",
                    )
                    raise

                delay = SIGNUP_RATE_LIMIT_DELAYS_SEC[attempt - 1]
                supabase_code = _exception_code(e) or "over_request_rate_limit"

                log_signup_event(
                    "SIGNUP_RETRY",
                    stage="AUTH_RETRY",
                    email=data.email,
                    auth_success=False,
                    profile_success=False,
                    attempt=attempt,
                    delay_sec=delay,
                    supabase_code=supabase_code,
                    error_message=str(e),
                )

                if attempt >= SIGNUP_RATE_LIMIT_MAX_ATTEMPTS:
                    # Spec: wait after final attempt, then raise original exception
                    time.sleep(delay)
                    log_signup_event(
                        "SIGNUP_RETRY_FAILED",
                        stage="AUTH_RETRY",
                        email=data.email,
                        duration_ms=auth_timer.ms(),
                        auth_success=False,
                        profile_success=False,
                        attempt=attempt,
                        max_attempts=SIGNUP_RATE_LIMIT_MAX_ATTEMPTS,
                        supabase_code=supabase_code,
                        error_message=str(e),
                        supabase_error=extract_supabase_error(e),
                        error_class="RATE_LIMIT",
                        level="error",
                    )
                    log_signup_event(
                        "SUPABASE_AUTH_FAIL",
                        stage="AUTH",
                        email=data.email,
                        duration_ms=auth_timer.ms(),
                        auth_success=False,
                        profile_success=False,
                        exception_type=type(e).__name__,
                        error_message=str(e),
                        supabase_error=extract_supabase_error(e),
                        error_class="RATE_LIMIT",
                        level="error",
                    )
                    raise

                time.sleep(delay)

        if last_auth_error is not None:
            raise last_auth_error

        if not auth_res or not auth_res.user:
            log_signup_event(
                "SUPABASE_AUTH_FAIL",
                stage="AUTH",
                email=data.email,
                duration_ms=auth_timer.ms(),
                auth_success=False,
                profile_success=False,
                exception_type="AuthNoUser",
                error_message="Failed to create auth user",
                error_class="AUTH_ERROR",
                level="error",
            )
            raise Exception("Failed to create auth user")

        user = auth_res.user
        user_id = user.id
        auth_duration_ms = auth_timer.ms()
        set_signup_auth_success(user_id)

        log_signup_event(
            "SUPABASE_AUTH_SUCCESS",
            stage="AUTH",
            email=data.email,
            user_id=user_id,
            duration_ms=auth_duration_ms,
            auth_success=True,
            profile_success=False,
            has_session=bool(getattr(auth_res, "session", None)),
        )

        # 2️⃣ Build profile payload (JSON-safe)
        profile_payload = {
            "full_name": data.full_name,
            "college_name": data.college_name,
            "course_name": data.course_name,
            "course_year": data.course_year,
        }

        if data.date_of_birth:
            profile_payload["date_of_birth"] = data.date_of_birth.isoformat()

        # 3️⃣ Check if profile exists
        profile_timer = StageTimer()
        log_signup_event(
            "PROFILE_LOOKUP_START",
            stage="PROFILE_LOOKUP",
            email=data.email,
            user_id=user_id,
            auth_success=True,
            profile_success=False,
        )

        try:
            existing_profile = (
                admin
                .table("profiles")
                .select("id")
                .eq("id", user.id)
                .execute()
            )
        except Exception as e:
            log_signup_event(
                "PROFILE_LOOKUP_END",
                stage="PROFILE_LOOKUP",
                email=data.email,
                user_id=user_id,
                duration_ms=profile_timer.ms(),
                auth_success=True,
                profile_success=False,
                exception_type=type(e).__name__,
                error_message=str(e),
                supabase_error=extract_supabase_error(e),
                error_class=classify_signup_error(e, auth_success=True),
                level="error",
            )
            raise

        profile_exists = bool(existing_profile.data)
        log_signup_event(
            "PROFILE_LOOKUP_END",
            stage="PROFILE_LOOKUP",
            email=data.email,
            user_id=user_id,
            auth_success=True,
            profile_success=False,
            exists=profile_exists,
            duration_ms=profile_timer.ms(),
        )

        if profile_exists:
            log_signup_event(
                "PROFILE_UPDATE_START",
                stage="PROFILE_UPDATE",
                email=data.email,
                user_id=user_id,
                auth_success=True,
                profile_success=False,
                profile_op="update",
            )
            update_timer = StageTimer()
            try:
                (
                    admin
                    .table("profiles")
                    .update(profile_payload)
                    .eq("id", user.id)
                    .execute()
                )
            except Exception as e:
                log_signup_event(
                    "PROFILE_UPDATE_FAIL",
                    stage="PROFILE_UPDATE",
                    email=data.email,
                    user_id=user_id,
                    duration_ms=update_timer.ms(),
                    auth_success=True,
                    profile_success=False,
                    profile_op="update",
                    exception_type=type(e).__name__,
                    error_message=str(e),
                    supabase_error=extract_supabase_error(e),
                    error_class=classify_signup_error(e, auth_success=True),
                    level="error",
                )
                raise

            log_signup_event(
                "PROFILE_UPDATE_SUCCESS",
                stage="PROFILE_UPDATE",
                email=data.email,
                user_id=user_id,
                duration_ms=update_timer.ms(),
                auth_success=True,
                profile_success=True,
                profile_op="update",
            )
            profile_op = "update"
        else:
            insert_payload = {
                "id": user.id,
                **profile_payload,
            }

            log_signup_event(
                "PROFILE_INSERT_START",
                stage="PROFILE_INSERT",
                email=data.email,
                user_id=user_id,
                auth_success=True,
                profile_success=False,
                profile_op="insert",
            )
            insert_timer = StageTimer()
            try:
                (
                    admin
                    .table("profiles")
                    .insert(insert_payload)
                    .execute()
                )
            except Exception as e:
                log_signup_event(
                    "PROFILE_INSERT_FAIL",
                    stage="PROFILE_INSERT",
                    email=data.email,
                    user_id=user_id,
                    duration_ms=insert_timer.ms(),
                    auth_success=True,
                    profile_success=False,
                    profile_op="insert",
                    exception_type=type(e).__name__,
                    error_message=str(e),
                    supabase_error=extract_supabase_error(e),
                    error_class=classify_signup_error(e, auth_success=True),
                    level="error",
                )
                raise

            log_signup_event(
                "PROFILE_INSERT_SUCCESS",
                stage="PROFILE_INSERT",
                email=data.email,
                user_id=user_id,
                duration_ms=insert_timer.ms(),
                auth_success=True,
                profile_success=True,
                profile_op="insert",
            )
            profile_op = "insert"

        profile_duration_ms = profile_timer.ms()
        total_ms = total_timer.ms()
        set_signup_profile_success()

        log_signup_event(
            "SIGNUP_SERVICE_SUCCESS",
            stage="SERVICE",
            email=data.email,
            user_id=user_id,
            duration_ms=total_ms,
            auth_success=True,
            profile_success=True,
            auth_duration_ms=round(auth_duration_ms, 2),
            profile_duration_ms=round(profile_duration_ms, 2),
            profile_op=profile_op,
        )

        if total_ms > SIGNUP_SLOW_MS:
            log_signup_event(
                "SIGNUP_SLOW",
                stage="SERVICE",
                email=data.email,
                user_id=user_id,
                duration_ms=total_ms,
                auth_success=True,
                profile_success=True,
                auth_duration_ms=round(auth_duration_ms, 2),
                profile_duration_ms=round(profile_duration_ms, 2),
                slow_threshold_ms=SIGNUP_SLOW_MS,
                level="warning",
            )

        return {
            "user_id": user.id,
            "email": user.email,
        }

    # -------------------------------------------------
    # LOGIN
    # -------------------------------------------------
    @staticmethod
    def login(data: LoginRequest) -> dict:
        supabase = get_supabase_anon()

        res = supabase.auth.sign_in_with_password({
            "email": data.email,
            "password": data.password,
        })

        if not res or not res.session:
            raise Exception("Invalid email or password")

        return {
            "access_token": res.session.access_token,
            "refresh_token": res.session.refresh_token,
        }

    # -------------------------------------------------
    # RESET PASSWORD
    # -------------------------------------------------
    @staticmethod
    def reset_password(email: str):
        supabase = get_supabase_anon()
        supabase.auth.reset_password_for_email(email)

    # -------------------------------------------------
    # GET CURRENT USER (/me)
    # -------------------------------------------------
    @staticmethod
    def get_current_user(access_token: str) -> dict:
        supabase = get_supabase_anon()

        res = supabase.auth.get_user(access_token)

        if not res or not res.user:
            raise Exception("Invalid or expired token")

        user = res.user

        return {
            "id": user.id,
            "email": user.email,
            "created_at": user.created_at,
        }
