# backend/routers/dashboard.py

from fastapi import APIRouter, Depends, HTTPException, status
from core.auth_dependencies import require_auth
from database.supabase_client import get_supabase_admin
from services.emotion_service import EmotionService
from typing import Optional

router = APIRouter(prefix="/user", tags=["Dashboard"])


# -------------------------------------------------
# COMBINED DASHBOARD ENDPOINT (OPTIMIZED)
# -------------------------------------------------
@router.get("/dashboard")
async def get_user_dashboard(user: dict = Depends(require_auth)):
    """
    Combined endpoint that returns all dashboard data in a single request:
    - Profile information
    - Recent assessment history (last 10)
    - Total assessment count
    - Latest emotion summary (if available)
    
    This reduces multiple API calls to one, improving frontend performance.
    """
    admin = get_supabase_admin()
    user_id = user["id"]
    
    # -------------------------------------------------
    # PARALLEL QUERIES FOR PERFORMANCE
    # -------------------------------------------------
    
    # 1. Get profile (specific fields only)
    profile_res = (
        admin
        .table("profiles")
        .select("id, full_name, date_of_birth, college_name, course_name, course_year, created_at")
        .eq("id", user_id)
        .single()
        .execute()
    )
    
    # 2. Get recent assessments (limited to 10, specific fields)
    assessments_res = (
        admin
        .table("assessments")
        .select("id, completed_at, normalized_score, pressure_level")
        .eq("user_id", user_id)
        .not_.is_("completed_at", None)
        .order("completed_at", desc=True)
        .limit(10)
        .execute()
    )
    
    # 3. Get total assessment count (lightweight query)
    count_res = (
        admin
        .table("assessments")
        .select("id", count="exact")
        .eq("user_id", user_id)
        .not_.is_("completed_at", None)
        .execute()
    )
    
    # Build response
    profile_data = profile_res.data if profile_res.data else {}
    assessments = assessments_res.data or []
    total_assessments = count_res.count or 0
    
    # 4. Get latest emotion summary (best effort, non-blocking)
    latest_emotion_summary = None
    if assessments:
        try:
            latest_assessment_id = assessments[0]["id"]
            session = EmotionService.get_or_create_emotion_session(
                assessment_id=latest_assessment_id,
                user_id=user_id
            )
            if session and session.get("ended_at"):
                latest_emotion_summary = EmotionService.aggregate_cv_emotions(session["id"])
        except Exception as e:
            print(f"[Dashboard] Could not fetch emotion summary: {str(e)}")
    
    return {
        "profile": {
            "id": user_id,
            "email": user["email"],
            **profile_data,
        },
        "assessments": {
            "recent": assessments,
            "total_count": total_assessments,
        },
        "latest_emotion_summary": latest_emotion_summary,
    }
