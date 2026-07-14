# backend/services/auth_service.py

from typing import Optional

from database.supabase_client import (
    get_supabase_anon,
    get_supabase_admin,
)
from schemas.auth import SignupRequest, LoginRequest
from core.request_context import set_signup_auth_success, set_signup_profile_success
from core.signup_logging import (
    SIGNUP_SLOW_MS,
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
from core.supabase_retry import with_supabase_retry


def _is_duplicate_profile_error(exc: BaseException) -> bool:
    msg = str(exc).lower()
    return any(
        s in msg
        for s in (
            "duplicate",
            "unique",
            "already exists",
            "conflict",
        )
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

        # 1️⃣ Create auth user — retries transient failures only (never repeats after success)
        log_signup_event(
            "SUPABASE_AUTH_START",
            stage="AUTH",
            email=data.email,
            auth_success=False,
            profile_success=False,
        )
        auth_timer = StageTimer()
        try:
            auth_res = with_supabase_retry(
                lambda: anon.auth.sign_up({
                    "email": data.email,
                    "password": data.password,
                }),
                operation="AUTH_SIGN_UP",
                email=data.email,
                auth_success=False,
                profile_success=False,
            )
        except Exception as e:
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

        # 3️⃣ Profile path — auth already succeeded; NEVER re-call sign_up here.
        #    Retries apply only to lookup / insert / update.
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
            existing_profile = with_supabase_retry(
                lambda: (
                    admin
                    .table("profiles")
                    .select("id")
                    .eq("id", user.id)
                    .execute()
                ),
                operation="PROFILE_LOOKUP",
                email=data.email,
                user_id=user_id,
                auth_success=True,
                profile_success=False,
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
            # Idempotent: profile already present — update fields, then success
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
                with_supabase_retry(
                    lambda: (
                        admin
                        .table("profiles")
                        .update(profile_payload)
                        .eq("id", user.id)
                        .execute()
                    ),
                    operation="PROFILE_UPDATE",
                    email=data.email,
                    user_id=user_id,
                    auth_success=True,
                    profile_success=False,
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
                with_supabase_retry(
                    lambda: (
                        admin
                        .table("profiles")
                        .insert(insert_payload)
                        .execute()
                    ),
                    operation="PROFILE_INSERT",
                    email=data.email,
                    user_id=user_id,
                    auth_success=True,
                    profile_success=False,
                )
                profile_op = "insert"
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
            except Exception as e:
                # Race / partial completion: profile may already exist — finish safely
                if _is_duplicate_profile_error(e):
                    existing = with_supabase_retry(
                        lambda: (
                            admin
                            .table("profiles")
                            .select("id")
                            .eq("id", user.id)
                            .execute()
                        ),
                        operation="PROFILE_LOOKUP",
                        email=data.email,
                        user_id=user_id,
                        auth_success=True,
                        profile_success=False,
                    )
                    if existing.data:
                        with_supabase_retry(
                            lambda: (
                                admin
                                .table("profiles")
                                .update(profile_payload)
                                .eq("id", user.id)
                                .execute()
                            ),
                            operation="PROFILE_UPDATE",
                            email=data.email,
                            user_id=user_id,
                            auth_success=True,
                            profile_success=False,
                        )
                        profile_op = "update"
                        log_signup_event(
                            "PROFILE_INSERT_SUCCESS",
                            stage="PROFILE_INSERT",
                            email=data.email,
                            user_id=user_id,
                            duration_ms=insert_timer.ms(),
                            auth_success=True,
                            profile_success=True,
                            profile_op="update",
                            note="duplicate_resolved_to_update",
                        )
                    else:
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
                else:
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
        total_timer = LoginStageTimer()
        supabase = get_supabase_anon()

        log_login_event(
            "LOGIN_AUTH_START",
            stage="AUTH",
            email=data.email,
            auth_success=False,
            profile_success=False,
        )

        auth_timer = LoginStageTimer()
        log_login_event(
            "SUPABASE_LOGIN_REQUEST",
            stage="AUTH",
            email=data.email,
            auth_success=False,
            profile_success=False,
        )

        try:
            res = supabase.auth.sign_in_with_password({
                "email": data.email,
                "password": data.password,
            })
        except Exception as e:
            auth_ms = auth_timer.ms()
            supabase_err = extract_login_supabase_error(e)
            failure_class = classify_login_failure(
                exc=e,
                supabase_error=supabase_err,
                auth_user_found=False,
                session_returned=False,
                access_token_returned=False,
                refresh_token_returned=False,
                user_object_returned=False,
                profile_lookup_executed=False,
                profile_existed=None,
            )
            log_login_event(
                "SUPABASE_LOGIN_RESPONSE",
                stage="AUTH",
                email=data.email,
                duration_ms=auth_ms,
                auth_duration_ms=round(auth_ms, 2),
                auth_success=False,
                profile_success=False,
                exception_type=type(e).__name__,
                error_message=str(e),
                supabase_error=supabase_err,
                supabase_error_code=supabase_error_code(e, supabase_err),
                supabase_error_message=supabase_error_message(e, supabase_err),
                response_body=safe_response_body(supabase_err),
                stacktrace=supabase_err.get("traceback"),
                auth_user_found=False,
                session_returned=False,
                access_token_returned=False,
                refresh_token_returned=False,
                user_object_returned=False,
                profile_lookup_executed=False,
                profile_existed=None,
                failure_class=failure_class,
                level="error",
            )
            log_login_event(
                "LOGIN_AUTH_FAIL",
                stage="AUTH",
                email=data.email,
                duration_ms=auth_ms,
                auth_duration_ms=round(auth_ms, 2),
                auth_success=False,
                profile_success=False,
                exception_type=type(e).__name__,
                error_message=str(e),
                supabase_error=supabase_err,
                supabase_error_code=supabase_error_code(e, supabase_err),
                supabase_error_message=supabase_error_message(e, supabase_err),
                response_body=safe_response_body(supabase_err),
                stacktrace=supabase_err.get("traceback"),
                auth_user_found=False,
                session_returned=False,
                access_token_returned=False,
                refresh_token_returned=False,
                user_object_returned=False,
                profile_lookup_executed=False,
                failure_class=failure_class,
                level="error",
            )
            raise

        session = getattr(res, "session", None) if res else None
        user = getattr(res, "user", None) if res else None
        if user is None and session is not None:
            user = getattr(session, "user", None)

        access_token = getattr(session, "access_token", None) if session else None
        refresh_token = getattr(session, "refresh_token", None) if session else None
        user_id = getattr(user, "id", None) if user else None
        auth_ms = auth_timer.ms()

        auth_user_found = user is not None
        session_returned = session is not None
        access_token_returned = bool(access_token)
        refresh_token_returned = bool(refresh_token)
        user_object_returned = user is not None

        log_login_event(
            "SUPABASE_LOGIN_RESPONSE",
            stage="AUTH",
            email=data.email,
            user_id=user_id,
            duration_ms=auth_ms,
            auth_duration_ms=round(auth_ms, 2),
            auth_success=bool(session_returned and access_token_returned),
            profile_success=False,
            auth_user_found=auth_user_found,
            session_returned=session_returned,
            access_token_returned=access_token_returned,
            refresh_token_returned=refresh_token_returned,
            user_object_returned=user_object_returned,
            has_session=session_returned,
            # Never log token values — only presence flags above
        )

        # Identical gate to pre-observability behaviour
        if not res or not session:
            failure_class = classify_login_failure(
                auth_user_found=auth_user_found,
                session_returned=False,
                access_token_returned=False,
                refresh_token_returned=False,
                user_object_returned=user_object_returned,
                profile_lookup_executed=False,
            )
            log_login_event(
                "LOGIN_AUTH_FAIL",
                stage="AUTH",
                email=data.email,
                user_id=user_id,
                duration_ms=auth_ms,
                auth_duration_ms=round(auth_ms, 2),
                auth_success=False,
                profile_success=False,
                exception_type="AuthNoSession",
                error_message="Invalid email or password",
                auth_user_found=auth_user_found,
                session_returned=False,
                access_token_returned=False,
                refresh_token_returned=False,
                user_object_returned=user_object_returned,
                profile_lookup_executed=False,
                failure_class=failure_class,
                level="error",
            )
            log_login_event(
                "LOGIN_SESSION_FAIL",
                stage="SESSION",
                email=data.email,
                user_id=user_id,
                duration_ms=auth_ms,
                auth_success=False,
                profile_success=False,
                failure_class=failure_class,
                level="error",
            )
            raise Exception("Invalid email or password")

        # Token presence diagnostics only — do not change return/raise behaviour
        if not access_token or not refresh_token:
            failure_class = classify_login_failure(
                auth_user_found=auth_user_found,
                session_returned=True,
                access_token_returned=access_token_returned,
                refresh_token_returned=refresh_token_returned,
                user_object_returned=user_object_returned,
                profile_lookup_executed=False,
            )
            log_login_event(
                "LOGIN_SESSION_FAIL",
                stage="SESSION",
                email=data.email,
                user_id=user_id,
                auth_success=True,
                profile_success=False,
                exception_type="AuthTokenMissing",
                error_message="Session present but token(s) missing",
                access_token_returned=access_token_returned,
                refresh_token_returned=refresh_token_returned,
                failure_class=failure_class,
                level="warning",
            )

        # Diagnostic-only profile lookup — never affects login success/failure
        profile_timer = LoginStageTimer()
        profile_existed: Optional[bool] = None
        profile_lookup_executed = False
        log_login_event(
            "PROFILE_LOOKUP_START",
            stage="PROFILE",
            email=data.email,
            user_id=user_id,
            auth_success=True,
            profile_success=False,
            profile_lookup_executed=False,
        )
        try:
            profile_lookup_executed = True
            if user_id:
                admin = get_supabase_admin()
                profile_res = (
                    admin.table("profiles").select("id").eq("id", user_id).execute()
                )
                profile_existed = bool(getattr(profile_res, "data", None))
            else:
                profile_existed = False

            profile_ms = profile_timer.ms()
            if profile_existed:
                log_login_event(
                    "PROFILE_LOOKUP_SUCCESS",
                    stage="PROFILE",
                    email=data.email,
                    user_id=user_id,
                    duration_ms=profile_ms,
                    profile_duration_ms=round(profile_ms, 2),
                    auth_success=True,
                    profile_success=True,
                    profile_lookup_executed=True,
                    profile_existed=True,
                    exists=True,
                )
            else:
                failure_class = "LOGIN_PROFILE_NOT_FOUND"
                log_login_event(
                    "PROFILE_LOOKUP_FAIL",
                    stage="PROFILE",
                    email=data.email,
                    user_id=user_id,
                    duration_ms=profile_ms,
                    profile_duration_ms=round(profile_ms, 2),
                    auth_success=True,
                    profile_success=False,
                    profile_lookup_executed=True,
                    profile_existed=False,
                    exists=False,
                    failure_class=failure_class,
                    level="warning",
                )
                log_login_event(
                    "LOGIN_PROFILE_FAIL",
                    stage="PROFILE",
                    email=data.email,
                    user_id=user_id,
                    duration_ms=profile_ms,
                    profile_duration_ms=round(profile_ms, 2),
                    auth_success=True,
                    profile_success=False,
                    profile_lookup_executed=True,
                    profile_existed=False,
                    failure_class=failure_class,
                    level="warning",
                )
        except Exception as profile_exc:
            profile_ms = profile_timer.ms()
            supabase_err = extract_login_supabase_error(profile_exc)
            log_login_event(
                "PROFILE_LOOKUP_FAIL",
                stage="PROFILE",
                email=data.email,
                user_id=user_id,
                duration_ms=profile_ms,
                profile_duration_ms=round(profile_ms, 2),
                auth_success=True,
                profile_success=False,
                profile_lookup_executed=True,
                profile_existed=None,
                exception_type=type(profile_exc).__name__,
                error_message=str(profile_exc),
                supabase_error=supabase_err,
                supabase_error_code=supabase_error_code(profile_exc, supabase_err),
                supabase_error_message=supabase_error_message(
                    profile_exc, supabase_err
                ),
                response_body=safe_response_body(supabase_err),
                stacktrace=supabase_err.get("traceback"),
                failure_class="LOGIN_PROFILE_NOT_FOUND",
                level="warning",
            )
            log_login_event(
                "LOGIN_PROFILE_FAIL",
                stage="PROFILE",
                email=data.email,
                user_id=user_id,
                duration_ms=profile_ms,
                auth_success=True,
                profile_success=False,
                profile_lookup_executed=True,
                failure_class="LOGIN_PROFILE_NOT_FOUND",
                level="warning",
            )
            # Do not raise — profile diagnostics must never change login behaviour

        profile_ms = profile_timer.ms()
        total_ms = total_timer.ms()

        log_login_event(
            "SESSION_CREATED",
            stage="SESSION",
            email=data.email,
            user_id=user_id,
            duration_ms=total_ms,
            auth_duration_ms=round(auth_ms, 2),
            profile_duration_ms=round(profile_ms, 2),
            total_login_duration_ms=round(total_ms, 2),
            auth_success=True,
            profile_success=bool(profile_existed),
            auth_user_found=True,
            session_returned=True,
            access_token_returned=access_token_returned,
            refresh_token_returned=refresh_token_returned,
            user_object_returned=user_object_returned,
            profile_lookup_executed=profile_lookup_executed,
            profile_existed=profile_existed,
            has_session=True,
        )

        # Identical return shape to pre-observability behaviour
        return {
            "access_token": session.access_token,
            "refresh_token": session.refresh_token,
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
