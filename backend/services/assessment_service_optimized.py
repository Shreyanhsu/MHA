"""
Optimized Assessment Service with:
- Async support
- Specific field selection (no SELECT *)
- Batch operations
- Performance improvements
"""
from database.supabase_client import get_supabase_admin
from datetime import datetime
from typing import List, Dict, Any, Optional
from services.emotion_service import EmotionService
import json


class AssessmentServiceOptimized:
    """
    Optimized version of AssessmentService with performance improvements.
    Can be gradually migrated to replace the original service.
    """

    # -------------------------------------------------
    # GET ASSESSMENT HISTORY (OPTIMIZED)
    # -------------------------------------------------
    @staticmethod
    def get_assessment_history_optimized(user_id: str, limit: int = 10):
        """
        Optimized version:
        - Specific field selection (no SELECT *)
        - Configurable limit (default 10)
        - Indexed query on user_id
        """
        admin = get_supabase_admin()

        res = (
            admin
            .table("assessments")
            .select("id, completed_at, normalized_score, pressure_level")
            .eq("user_id", user_id)
            .not_.is_("completed_at", None)
            .order("completed_at", desc=True)
            .limit(limit)
            .execute()
        )

        return res.data or []

    # -------------------------------------------------
    # GET ASSESSMENT RESULTS (OPTIMIZED)
    # -------------------------------------------------
    @staticmethod
    def get_assessment_results_optimized(user_id: str, assessment_id: str):
        """
        Optimized version:
        - Specific field selection
        - Single query for assessment validation
        - Efficient joins
        """
        admin = get_supabase_admin()

        # 1️⃣ Fetch assessment (specific fields only)
        assessment_res = (
            admin
            .table("assessments")
            .select("id, completed_at, total_score, normalized_score, pressure_level")
            .eq("id", assessment_id)
            .eq("user_id", user_id)
            .single()
            .execute()
        )

        if not assessment_res.data:
            raise Exception("Assessment not found")

        assessment = assessment_res.data

        if not assessment.get("completed_at"):
            raise Exception("Assessment not completed yet")

        # 2️⃣ Fetch MCQ answers with joins (specific fields)
        mcq_res = (
            admin
            .table("assessment_answers")
            .select("""
                question_id,
                selected_option_id,
                raw_score,
                final_score,
                questions!inner(question_text, category),
                question_options!inner(option_text)
            """)
            .eq("assessment_id", assessment_id)
            .execute()
        )

        # 3️⃣ Fetch text answers with joins (specific fields)
        text_res = (
            admin
            .table("assessment_text_answers")
            .select("""
                question_id,
                answer_text,
                questions!inner(question_text, category)
            """)
            .eq("assessment_id", assessment_id)
            .execute()
        )

        # 4️⃣ Fetch emotion summary (best effort)
        emotion_summary = None
        try:
            session = EmotionService.get_or_create_emotion_session(
                assessment_id=assessment_id,
                user_id=user_id
            )
            if session and session.get("ended_at"):
                emotion_summary = EmotionService.aggregate_cv_emotions(session["id"])
        except Exception as e:
            print(f"[AssessmentService] Could not fetch emotion summary: {str(e)}")

        # 5️⃣ Build response (lightweight)
        mcq_answers = [
            {
                "question_id": ans["question_id"],
                "question_text": ans["questions"]["question_text"],
                "category": ans["questions"]["category"],
                "selected_option": ans["question_options"]["option_text"],
                "raw_score": ans["raw_score"],
                "final_score": ans["final_score"],
            }
            for ans in (mcq_res.data or [])
        ]

        text_answers = [
            {
                "question_id": ans["question_id"],
                "question_text": ans["questions"]["question_text"],
                "category": ans["questions"]["category"],
                "answer_text": ans["answer_text"],
            }
            for ans in (text_res.data or [])
        ]

        return {
            "assessment_id": assessment["id"],
            "completed_at": assessment["completed_at"],
            "total_score": assessment["total_score"],
            "normalized_score": assessment["normalized_score"],
            "pressure_level": assessment["pressure_level"],
            "mcq_answers": mcq_answers,
            "text_answers": text_answers,
            "emotion_summary": emotion_summary,
        }

    # -------------------------------------------------
    # BATCH INSERT ANSWERS (OPTIMIZED)
    # -------------------------------------------------
    @staticmethod
    def batch_insert_answers(
        assessment_id: str,
        mcq_rows: List[Dict[str, Any]],
        text_rows: List[Dict[str, Any]]
    ):
        """
        Optimized batch insert for assessment answers.
        Uses single insert operations instead of multiple queries.
        """
        admin = get_supabase_admin()

        # Batch insert MCQ answers
        if mcq_rows:
            admin.table("assessment_answers").insert(mcq_rows).execute()

        # Batch insert text answers
        if text_rows:
            admin.table("assessment_text_answers").insert(text_rows).execute()

    # -------------------------------------------------
    # GET ACTIVE QUESTIONS (OPTIMIZED)
    # -------------------------------------------------
    @staticmethod
    def get_active_questions_optimized():
        """
        Optimized version:
        - Specific field selection
        - Single query with join instead of separate queries
        """
        admin = get_supabase_admin()

        # Single query with join
        questions_res = (
            admin
            .table("questions")
            .select("""
                id,
                question_text,
                category,
                question_type,
                max_score,
                is_reverse_scored,
                question_options(id, option_text, option_value)
            """)
            .eq("is_active", True)
            .execute()
        )

        questions = questions_res.data or []

        # Transform to expected format
        response = []
        for q in questions:
            options = q.pop("question_options", [])
            response.append({
                **q,
                "options": [
                    {
                        "id": opt["id"],
                        "text": opt["option_text"],
                        "value": opt["option_value"],
                    }
                    for opt in options
                ],
            })

        return response
