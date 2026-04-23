# backend/routers/admin.py

from fastapi import APIRouter, Depends, HTTPException, Query, status
from core.admin_dependencies import require_admin
from database.supabase_client import get_supabase_admin
from typing import Optional
import logging

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin", tags=["Admin"])


# -------------------------------------------------
# STATS / OVERVIEW
# -------------------------------------------------
@router.get("/stats")
def get_admin_stats(user: dict = Depends(require_admin)):
    """Dashboard overview stats: total users, assessments, avg score, high-risk count."""
    admin = get_supabase_admin()

    # Total users
    users_res = admin.table("profiles").select("id", count="exact").execute()
    total_users = users_res.count or 0

    # Total completed assessments
    assessments_res = (
        admin.table("assessments")
        .select("id", count="exact")
        .not_.is_("completed_at", None)
        .execute()
    )
    total_assessments = assessments_res.count or 0

    # Average normalized score
    scores_res = (
        admin.table("assessments")
        .select("normalized_score")
        .not_.is_("completed_at", None)
        .not_.is_("normalized_score", None)
        .execute()
    )
    scores = [r["normalized_score"] for r in (scores_res.data or []) if r.get("normalized_score") is not None]
    avg_score = round(sum(scores) / len(scores), 2) if scores else 0

    # High risk users (pressure_level = 'high')
    high_risk_res = (
        admin.table("assessments")
        .select("user_id")
        .eq("pressure_level", "high")
        .not_.is_("completed_at", None)
        .execute()
    )
    high_risk_user_ids = set(r["user_id"] for r in (high_risk_res.data or []))
    high_risk_count = len(high_risk_user_ids)

    return {
        "total_users": total_users,
        "total_assessments": total_assessments,
        "avg_score": avg_score,
        "high_risk_users": high_risk_count,
    }


# -------------------------------------------------
# USERS
# -------------------------------------------------
@router.get("/users")
def get_admin_users(
    search: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: dict = Depends(require_admin),
):
    """List all users with their assessment stats."""
    admin = get_supabase_admin()
    offset = (page - 1) * page_size

    # Get profiles
    query = admin.table("profiles").select(
        "id, full_name, college_name, course_name, course_year, created_at"
    )

    if search:
        query = query.ilike("full_name", f"%{search}%")

    query = query.order("created_at", desc=True).range(offset, offset + page_size - 1)
    profiles_res = query.execute()
    profiles = profiles_res.data or []

    # Count total for pagination
    count_query = admin.table("profiles").select("id", count="exact")
    if search:
        count_query = count_query.ilike("full_name", f"%{search}%")
    total = count_query.execute().count or 0

    # Get auth user emails (via supabase admin)
    user_ids = [p["id"] for p in profiles]

    # Get assessment stats per user
    enriched = []
    for p in profiles:
        uid = p["id"]

        # Get user email from auth
        try:
            auth_user = admin.auth.admin.get_user_by_id(uid)
            email = auth_user.user.email if auth_user and auth_user.user else "N/A"
        except Exception:
            email = "N/A"

        # Assessment count
        a_count = (
            admin.table("assessments")
            .select("id", count="exact")
            .eq("user_id", uid)
            .not_.is_("completed_at", None)
            .execute()
        )

        # Latest assessment score
        latest = (
            admin.table("assessments")
            .select("normalized_score, pressure_level, completed_at")
            .eq("user_id", uid)
            .not_.is_("completed_at", None)
            .order("completed_at", desc=True)
            .limit(1)
            .execute()
        )
        latest_data = latest.data[0] if latest.data else None

        enriched.append({
            **p,
            "email": email,
            "total_assessments": a_count.count or 0,
            "latest_score": latest_data.get("normalized_score") if latest_data else None,
            "latest_pressure_level": latest_data.get("pressure_level") if latest_data else None,
        })

    return {
        "users": enriched,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# -------------------------------------------------
# USER DETAIL
# -------------------------------------------------
@router.get("/users/{user_id}")
def get_admin_user_detail(user_id: str, user: dict = Depends(require_admin)):
    """Get detailed info for a single user."""
    admin = get_supabase_admin()

    # Profile
    profile_res = (
        admin.table("profiles")
        .select("*")
        .eq("id", user_id)
        .single()
        .execute()
    )
    if not profile_res.data:
        raise HTTPException(status_code=404, detail="User not found")

    # Email
    try:
        auth_user = admin.auth.admin.get_user_by_id(user_id)
        email = auth_user.user.email if auth_user and auth_user.user else "N/A"
    except Exception:
        email = "N/A"

    # All assessments
    assessments_res = (
        admin.table("assessments")
        .select("id, started_at, completed_at, total_score, normalized_score, pressure_level")
        .eq("user_id", user_id)
        .not_.is_("completed_at", None)
        .order("completed_at", desc=True)
        .execute()
    )

    return {
        "profile": {**profile_res.data, "email": email},
        "assessments": assessments_res.data or [],
    }


# -------------------------------------------------
# ASSESSMENTS
# -------------------------------------------------
@router.get("/assessments")
def get_admin_assessments(
    pressure_level: Optional[str] = Query(None),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    user: dict = Depends(require_admin),
):
    """List all completed assessments with filters."""
    admin = get_supabase_admin()
    offset = (page - 1) * page_size

    query = (
        admin.table("assessments")
        .select("id, user_id, started_at, completed_at, total_score, normalized_score, pressure_level")
        .not_.is_("completed_at", None)
    )

    if pressure_level:
        query = query.eq("pressure_level", pressure_level)

    query = query.order("completed_at", desc=True).range(offset, offset + page_size - 1)
    data_res = query.execute()

    # Total count
    count_query = (
        admin.table("assessments")
        .select("id", count="exact")
        .not_.is_("completed_at", None)
    )
    if pressure_level:
        count_query = count_query.eq("pressure_level", pressure_level)
    total = count_query.execute().count or 0

    # Enrich with user names
    assessments = data_res.data or []
    user_ids = list(set(a["user_id"] for a in assessments))

    user_map = {}
    for uid in user_ids:
        try:
            p = admin.table("profiles").select("full_name").eq("id", uid).single().execute()
            user_map[uid] = p.data.get("full_name", "Unknown") if p.data else "Unknown"
        except Exception:
            user_map[uid] = "Unknown"

    for a in assessments:
        a["user_name"] = user_map.get(a["user_id"], "Unknown")

    return {
        "assessments": assessments,
        "total": total,
        "page": page,
        "page_size": page_size,
    }


# -------------------------------------------------
# ASSESSMENT DETAIL
# -------------------------------------------------
@router.get("/assessments/{assessment_id}")
def get_admin_assessment_detail(assessment_id: str, user: dict = Depends(require_admin)):
    """Full assessment details including answers."""
    admin = get_supabase_admin()

    # Assessment
    assessment_res = (
        admin.table("assessments")
        .select("*")
        .eq("id", assessment_id)
        .single()
        .execute()
    )
    if not assessment_res.data:
        raise HTTPException(status_code=404, detail="Assessment not found")

    # Answers
    answers_res = (
        admin.table("assessment_answers")
        .select("question_id, selected_option_id, raw_score, final_score")
        .eq("assessment_id", assessment_id)
        .execute()
    )

    # Text answers
    text_answers_res = (
        admin.table("assessment_text_answers")
        .select("question_id, answer_text")
        .eq("assessment_id", assessment_id)
        .execute()
    )

    return {
        "assessment": assessment_res.data,
        "answers": answers_res.data or [],
        "text_answers": text_answers_res.data or [],
    }


# -------------------------------------------------
# QUESTIONS (CRUD)
# -------------------------------------------------
@router.get("/questions")
def get_admin_questions(user: dict = Depends(require_admin)):
    """List all questions with options."""
    admin = get_supabase_admin()

    questions_res = (
        admin.table("questions")
        .select("*")
        .order("id", desc=False)
        .execute()
    )

    questions = questions_res.data or []

    # Attach options to each question
    for q in questions:
        opts_res = (
            admin.table("question_options")
            .select("id, option_text, option_value")
            .eq("question_id", q["id"])
            .order("option_value", desc=False)
            .execute()
        )
        q["options"] = opts_res.data or []

    return {"questions": questions}


@router.post("/questions", status_code=status.HTTP_201_CREATED)
def create_admin_question(payload: dict, user: dict = Depends(require_admin)):
    """Create a new question."""
    admin = get_supabase_admin()

    question_data = {
        "question_text": payload["question_text"],
        "category": payload["category"],
        "question_type": payload["question_type"],
        "max_score": payload.get("max_score", 5),
        "is_reverse_scored": payload.get("is_reverse_scored", False),
        "is_active": payload.get("is_active", True),
    }

    res = admin.table("questions").insert(question_data).execute()
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to create question")

    return res.data[0]


@router.put("/questions/{question_id}")
def update_admin_question(question_id: int, payload: dict, user: dict = Depends(require_admin)):
    """Update an existing question."""
    admin = get_supabase_admin()

    update_data = {}
    for field in ["question_text", "category", "question_type", "max_score", "is_reverse_scored", "is_active"]:
        if field in payload:
            update_data[field] = payload[field]

    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    res = admin.table("questions").update(update_data).eq("id", question_id).execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Question not found")

    return res.data[0]


@router.delete("/questions/{question_id}")
def delete_admin_question(question_id: int, user: dict = Depends(require_admin)):
    """Soft-delete a question (set is_active = false)."""
    admin = get_supabase_admin()

    res = (
        admin.table("questions")
        .update({"is_active": False})
        .eq("id", question_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Question not found")

    return {"message": "Question deactivated", "id": question_id}


# -------------------------------------------------
# QUESTION OPTIONS (CRUD)
# -------------------------------------------------
@router.post("/questions/{question_id}/options", status_code=status.HTTP_201_CREATED)
def create_question_option(question_id: int, payload: dict, user: dict = Depends(require_admin)):
    """Add an option to a question."""
    admin = get_supabase_admin()

    option_data = {
        "question_id": question_id,
        "option_text": payload["option_text"],
        "option_value": payload["option_value"],
    }

    res = admin.table("question_options").insert(option_data).execute()
    if not res.data:
        raise HTTPException(status_code=500, detail="Failed to create option")

    return res.data[0]


@router.put("/questions/{question_id}/options/{option_id}")
def update_question_option(
    question_id: int,
    option_id: int,
    payload: dict,
    user: dict = Depends(require_admin)
):
    """Update a question option."""
    admin = get_supabase_admin()

    update_data = {}
    for field in ["option_text", "option_value"]:
        if field in payload:
            update_data[field] = payload[field]

    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    res = (
        admin.table("question_options")
        .update(update_data)
        .eq("id", option_id)
        .eq("question_id", question_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Option not found")

    return res.data[0]


@router.delete("/questions/{question_id}/options/{option_id}")
def delete_question_option(
    question_id: int,
    option_id: int,
    user: dict = Depends(require_admin)
):
    """Delete a question option."""
    admin = get_supabase_admin()

    res = (
        admin.table("question_options")
        .delete()
        .eq("id", option_id)
        .eq("question_id", question_id)
        .execute()
    )
    if not res.data:
        raise HTTPException(status_code=404, detail="Option not found")

    return {"message": "Option deleted", "id": option_id}


# -------------------------------------------------
# EMOTIONS
# -------------------------------------------------
@router.get("/emotions")
def get_admin_emotions(
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    user: dict = Depends(require_admin),
):
    """Emotion analytics: frequency, trends."""
    admin = get_supabase_admin()

    # Get all emotion snapshots with session info
    snapshots_res = (
        admin.table("emotion_snapshots")
        .select("emotion_label, confidence, captured_at, emotion_session_id")
        .order("captured_at", desc=True)
        .range(0, 999)
        .execute()
    )
    snapshots = snapshots_res.data or []

    # Frequency count
    freq: dict[str, int] = {}
    for s in snapshots:
        label = s["emotion_label"]
        freq[label] = freq.get(label, 0) + 1

    # Sort by frequency
    sorted_freq = sorted(freq.items(), key=lambda x: x[1], reverse=True)
    dominant = sorted_freq[0][0] if sorted_freq else "N/A"

    # Monthly trend (group by month)
    monthly: dict[str, dict[str, int]] = {}
    for s in snapshots:
        captured = s.get("captured_at", "")
        if captured:
            month_key = captured[:7]  # YYYY-MM
            label = s["emotion_label"]
            if month_key not in monthly:
                monthly[month_key] = {}
            monthly[month_key][label] = monthly[month_key].get(label, 0) + 1

    return {
        "frequency": [{"emotion": k, "count": v} for k, v in sorted_freq],
        "dominant_emotion": dominant,
        "total_snapshots": len(snapshots),
        "monthly_trends": monthly,
    }


# -------------------------------------------------
# HIGH-RISK USERS
# -------------------------------------------------
@router.get("/high-risk")
def get_high_risk_users(user: dict = Depends(require_admin)):
    """Get users flagged as high risk based on latest assessment."""
    admin = get_supabase_admin()

    # Get all high-pressure assessments
    high_res = (
        admin.table("assessments")
        .select("id, user_id, normalized_score, pressure_level, completed_at")
        .eq("pressure_level", "high")
        .not_.is_("completed_at", None)
        .order("completed_at", desc=True)
        .execute()
    )

    assessments = high_res.data or []

    # Deduplicate by user (keep latest)
    seen: dict[str, dict] = {}
    for a in assessments:
        uid = a["user_id"]
        if uid not in seen:
            seen[uid] = a

    # Enrich with user info
    risk_users = []
    for uid, assessment in seen.items():
        try:
            profile = admin.table("profiles").select("full_name").eq("id", uid).single().execute()
            name = profile.data.get("full_name", "Unknown") if profile.data else "Unknown"
        except Exception:
            name = "Unknown"

        try:
            auth_user = admin.auth.admin.get_user_by_id(uid)
            email = auth_user.user.email if auth_user and auth_user.user else "N/A"
        except Exception:
            email = "N/A"

        risk_users.append({
            "user_id": uid,
            "full_name": name,
            "email": email,
            "normalized_score": assessment["normalized_score"],
            "pressure_level": assessment["pressure_level"],
            "last_assessment_date": assessment["completed_at"],
            "assessment_id": assessment["id"],
        })

    return {"high_risk_users": risk_users, "total": len(risk_users)}


# -------------------------------------------------
# ANALYTICS (CHARTS DATA)
# -------------------------------------------------
@router.get("/analytics")
def get_admin_analytics(user: dict = Depends(require_admin)):
    """Aggregated data for charts: assessments over time, category scores, emotion distribution."""
    admin = get_supabase_admin()

    # 1. Assessments over time (by month)
    assessments_res = (
        admin.table("assessments")
        .select("completed_at, normalized_score, pressure_level")
        .not_.is_("completed_at", None)
        .order("completed_at", desc=False)
        .execute()
    )
    assessments = assessments_res.data or []

    monthly_assessments: dict[str, dict] = {}
    for a in assessments:
        month = a["completed_at"][:7]
        if month not in monthly_assessments:
            monthly_assessments[month] = {"month": month, "count": 0, "total_score": 0}
        monthly_assessments[month]["count"] += 1
        if a.get("normalized_score") is not None:
            monthly_assessments[month]["total_score"] += float(a["normalized_score"])

    assessments_over_time = []
    for m in sorted(monthly_assessments.keys()):
        entry = monthly_assessments[m]
        entry["avg_score"] = round(entry["total_score"] / entry["count"], 2) if entry["count"] else 0
        del entry["total_score"]
        assessments_over_time.append(entry)

    # 2. Category scores (from answers + questions)
    answers_res = (
        admin.table("assessment_answers")
        .select("question_id, final_score")
        .execute()
    )
    answers = answers_res.data or []

    questions_res = (
        admin.table("questions")
        .select("id, category")
        .execute()
    )
    q_map = {q["id"]: q["category"] for q in (questions_res.data or [])}

    cat_scores: dict[str, list[int]] = {}
    for ans in answers:
        cat = q_map.get(ans["question_id"])
        if cat:
            if cat not in cat_scores:
                cat_scores[cat] = []
            cat_scores[cat].append(ans["final_score"])

    category_averages = [
        {"category": cat, "avg_score": round(sum(scores) / len(scores), 2), "count": len(scores)}
        for cat, scores in sorted(cat_scores.items())
    ]

    # 3. Pressure distribution
    pressure_dist: dict[str, int] = {"low": 0, "moderate": 0, "high": 0}
    for a in assessments:
        level = a.get("pressure_level")
        if level in pressure_dist:
            pressure_dist[level] += 1

    return {
        "assessments_over_time": assessments_over_time,
        "category_scores": category_averages,
        "pressure_distribution": [
            {"level": k, "count": v} for k, v in pressure_dist.items()
        ],
    }


# -------------------------------------------------
# ADMIN ROLE CHECK (for frontend)
# -------------------------------------------------
@router.get("/verify")
def verify_admin(user: dict = Depends(require_admin)):
    """Simple endpoint to verify admin access."""
    return {"is_admin": True, "email": user.get("email")}
