# backend/routers/users.py

from fastapi import APIRouter, Depends, HTTPException, status

from core.auth_dependencies import require_auth
from database.supabase_client import get_supabase_admin
from schemas.profile import ProfileResponse, ProfileUpdateRequest

router = APIRouter(prefix="/users", tags=["Users"])


# -------------------------------------------------
# HEALTH / PING
# -------------------------------------------------
@router.get("/ping")
def user_ping():
    return {"user": "ok"}


# -------------------------------------------------
# GET MY PROFILE
# -------------------------------------------------
@router.get("/me/profile", response_model=ProfileResponse)
def get_my_profile(user: dict = Depends(require_auth)):
    admin = get_supabase_admin()

    res = (
        admin
        .table("profiles")
        .select("id, full_name, date_of_birth, college_name, course_name, course_year, created_at")
        .eq("id", user["id"])
        .single()
        .execute()
    )

    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Profile not found",
        )

    profile = res.data

    return {
        "id": user["id"],
        "email": user["email"],
        **profile,
    }


# -------------------------------------------------
# UPDATE MY PROFILE
# -------------------------------------------------
@router.put("/me/profile")
def update_my_profile(
    payload: ProfileUpdateRequest,
    user: dict = Depends(require_auth),
):
    admin = get_supabase_admin()

    update_data = payload.dict(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided for update",
        )

    # Convert date → ISO string
    if "date_of_birth" in update_data and update_data["date_of_birth"]:
        update_data["date_of_birth"] = update_data["date_of_birth"].isoformat()

    (
        admin
        .table("profiles")
        .update(update_data)
        .eq("id", user["id"])
        .execute()
    )

    return {"message": "Profile updated successfully"}
