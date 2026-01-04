# backend/services/auth_service.py

from database.supabase_client import (
    get_supabase_anon,
    get_supabase_admin,
)
from schemas.auth import SignupRequest, LoginRequest


class AuthService:

    # -------------------------------------------------
    # SIGNUP (AUTH + PROFILE UPSERT)
    # -------------------------------------------------
    @staticmethod
    def signup(data: SignupRequest) -> dict:
        anon = get_supabase_anon()
        admin = get_supabase_admin()

        # 1️⃣ Create or fetch auth user
        auth_res = anon.auth.sign_up({
            "email": data.email,
            "password": data.password,
        })

        if not auth_res or not auth_res.user:
            raise Exception("Failed to create auth user")

        user = auth_res.user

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
        existing_profile = (
            admin
            .table("profiles")
            .select("id")
            .eq("id", user.id)
            .execute()
        )

        if existing_profile.data:
            # 🔁 UPDATE existing profile
            (
                admin
                .table("profiles")
                .update(profile_payload)
                .eq("id", user.id)
                .execute()
            )
        else:
            # ➕ INSERT new profile
            insert_payload = {
                "id": user.id,
                **profile_payload,
            }

            (
                admin
                .table("profiles")
                .insert(insert_payload)
                .execute()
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
