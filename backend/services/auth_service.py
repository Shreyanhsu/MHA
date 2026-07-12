# backend/services/auth_service.py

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
