# backend/services/assessment_service.py

from database.supabase_client import get_supabase_admin
from datetime import datetime
from typing import List, Dict, Any


class AssessmentService:

    # -------------------------------------------------
    # FETCH ACTIVE QUESTIONS + OPTIONS
    # -------------------------------------------------
    @staticmethod
    def get_active_questions():
        admin = get_supabase_admin()

        questions_res = (
            admin
            .table("questions")
            .select(
                "id, question_text, category, question_type, max_score, is_reverse_scored"
            )
            .eq("is_active", True)
            .execute()
        )

        questions = questions_res.data or []

        options_res = (
            admin
            .table("question_options")
            .select("id, question_id, option_text, option_value")
            .execute()
        )

        options = options_res.data or []

        options_map: Dict[int, List[Dict[str, Any]]] = {}
        for opt in options:
            options_map.setdefault(opt["question_id"], []).append({
                "id": opt["id"],
                "text": opt["option_text"],
                "value": opt["option_value"],
            })

        response = []
        for q in questions:
            response.append({
                "id": q["id"],
                "question_text": q["question_text"],
                "category": q["category"],
                "question_type": q["question_type"],
                "max_score": q["max_score"],
                "is_reverse_scored": q["is_reverse_scored"],
                "options": options_map.get(q["id"], []),
            })

        return response

    # -------------------------------------------------
    # START ASSESSMENT
    # -------------------------------------------------
    @staticmethod
    def start_assessment(user_id: str):
        admin = get_supabase_admin()

        profile_check = (
            admin
            .table("profiles")
            .select("id")
            .eq("id", user_id)
            .execute()
        )

        if not profile_check.data:
            raise Exception("Profile not found for user")

        res = (
            admin
            .table("assessments")
            .insert({"user_id": user_id})
            .execute()
        )

        assessment = res.data[0]

        return {
            "assessment_id": assessment["id"],
            "started_at": assessment["started_at"],
        }

    # -------------------------------------------------
    # SUBMIT ASSESSMENT (LIKERT + OPEN TEXT)
    # -------------------------------------------------
    @staticmethod
    def submit_assessment(
        user_id: str,
        assessment_id: str,
        answers: List[Dict[str, Any]],
    ):
        admin = get_supabase_admin()

        # -------------------------------------------------
        # LOAD QUESTIONS METADATA
        # -------------------------------------------------
        questions_res = (
            admin
            .table("questions")
            .select("id, question_type, max_score, is_reverse_scored")
            .execute()
        )

        questions = {q["id"]: q for q in (questions_res.data or [])}

        # -------------------------------------------------
        # LOAD OPTIONS ONLY FOR LIKERT ANSWERS
        # -------------------------------------------------
        option_ids = [
            a["selected_option_id"]
            for a in answers
            if a.get("selected_option_id") is not None
        ]

        options = {}
        if option_ids:
            options_res = (
                admin
                .table("question_options")
                .select("id, option_value, question_id")
                .in_("id", option_ids)
                .execute()
            )
            options = {o["id"]: o for o in (options_res.data or [])}

        mcq_rows = []
        text_rows = []

        total_score = 0
        max_possible_score = 0

        # -------------------------------------------------
        # PROCESS ANSWERS
        # -------------------------------------------------
        for ans in answers:
            question_id = ans.get("question_id")

            if question_id not in questions:
                raise ValueError(f"Invalid question_id={question_id}")

            q = questions[question_id]
            q_type = q["question_type"]

            # -------------------------
            # LIKERT QUESTION
            # -------------------------
            if q_type == "likert":
                option_id = ans.get("selected_option_id")

                if option_id is None:
                    raise ValueError(
                        f"Missing selected_option_id for likert question {question_id}"
                    )

                if option_id not in options:
                    raise ValueError(
                        f"Invalid selected_option_id={option_id} for question {question_id}"
                    )

                raw_score = options[option_id]["option_value"]
                max_score = q["max_score"]

                if max_score is None:
                    raise ValueError(
                        f"Likert question {question_id} missing max_score"
                    )

                if q["is_reverse_scored"]:
                    final_score = (max_score + 1) - raw_score
                else:
                    final_score = raw_score

                total_score += final_score
                max_possible_score += max_score

                mcq_rows.append({
                    "assessment_id": assessment_id,
                    "question_id": question_id,
                    "selected_option_id": option_id,
                    "raw_score": raw_score,
                    "final_score": final_score,
                })

            # -------------------------
            # OPEN TEXT QUESTION
            # -------------------------
            elif q_type == "open_text":
                text = ans.get("answer_text")

                if not text or not text.strip():
                    raise ValueError(
                        f"Missing answer_text for open_text question {question_id}"
                    )

                text_rows.append({
                    "assessment_id": assessment_id,
                    "question_id": question_id,
                    "answer_text": text.strip(),
                })

            else:
                raise ValueError(f"Unsupported question_type={q_type}")

        # -------------------------------------------------
        # INSERT ANSWERS
        # -------------------------------------------------
        if mcq_rows:
            admin.table("assessment_answers").insert(mcq_rows).execute()

        if text_rows:
            admin.table("assessment_text_answers").insert(text_rows).execute()

        # -------------------------------------------------
        # FINAL SCORING
        # -------------------------------------------------
        normalized_score = None
        pressure_level = None

        if max_possible_score > 0:
            normalized_score = round(
                (total_score / max_possible_score) * 100, 2
            )

            if normalized_score < 40:
                pressure_level = "low"
            elif normalized_score < 70:
                pressure_level = "moderate"
            else:
                pressure_level = "high"

        completed_at = datetime.utcnow().isoformat()

        admin.table("assessments").update({
            "completed_at": completed_at,
            "total_score": total_score,
            "normalized_score": normalized_score,
            "pressure_level": pressure_level,
        }).eq("id", assessment_id).eq("user_id", user_id).execute()

        return {
            "assessment_id": assessment_id,
            "total_score": total_score,
            "normalized_score": normalized_score,
            "pressure_level": pressure_level,
            "completed_at": completed_at,
        }

    # -------------------------------------------------
    # GET ACTIVE ASSESSMENT
    # -------------------------------------------------
    @staticmethod
    def get_active_assessment(user_id: str) -> dict | None:
        admin = get_supabase_admin()

        res = (
            admin
            .table("assessments")
            .select("id, started_at")
            .eq("user_id", user_id)
            .is_("completed_at", None)
            .order("started_at", desc=True)
            .limit(1)
            .execute()
        )

        if not res.data:
            return None

        assessment = res.data[0]

        return {
            "assessment_id": assessment["id"],
            "status": "IN_PROGRESS",
            "started_at": assessment["started_at"],
            "expires_at": None,  # reserved for future
        }
