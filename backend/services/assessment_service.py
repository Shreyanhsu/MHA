from database.supabase_client import get_supabase_admin
from datetime import datetime
from typing import List, Dict, Any, Optional
from services.emotion_service import EmotionService
import json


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
        assessment_id = assessment["id"]

        # Start emotion session (BEST EFFORT)
        try:
            EmotionService.create_emotion_session(assessment_id)
        except Exception:
            pass

        return {
            "assessment_id": assessment_id,
            "started_at": assessment["started_at"],
        }

    # -------------------------------------------------
    # SUBMIT ASSESSMENT (IDEMPOTENT + DEBUGGED)
    # -------------------------------------------------
    @staticmethod
    def submit_assessment(
        user_id: str,
        assessment_id: str,
        answers: List[Dict[str, Any]],
    ):
        admin = get_supabase_admin()

        print("\n================ SUBMIT DEBUG START ================")
        print("User ID:", user_id)
        print("Assessment ID:", assessment_id)
        print("Raw Answers Payload:")
        print(json.dumps(answers, indent=2))

        # -------------------------------------------------
        # LOAD QUESTIONS (ONLY THOSE ANSWERED)
        # -------------------------------------------------
        question_ids = [a["question_id"] for a in answers]

        print("[DEBUG] Question IDs received:", question_ids)

        questions_res = (
            admin
            .table("questions")
            .select("id, question_type, max_score, is_reverse_scored")
            .in_("id", question_ids)
            .execute()
        )

        questions = {q["id"]: q for q in (questions_res.data or [])}
        print("[DEBUG] Questions found in DB:", list(questions.keys()))

        # -------------------------------------------------
        # LOAD OPTIONS FOR LIKERT ANSWERS
        # -------------------------------------------------
        option_ids = [
            a["selected_option_id"]
            for a in answers
            if a.get("selected_option_id") is not None
        ]

        print("[DEBUG] Option IDs received:", option_ids)

        options = {}
        if option_ids:
            options_res = (
                admin
                .table("question_options")
                .select("id, option_value")
                .in_("id", option_ids)
                .execute()
            )
            options = {o["id"]: o for o in (options_res.data or [])}

        print("[DEBUG] Options found in DB:", list(options.keys()))

        mcq_rows = []
        text_rows = []

        total_score = 0
        max_possible_score = 0

        # -------------------------------------------------
        # PROCESS ANSWERS
        # -------------------------------------------------
        for idx, ans in enumerate(answers):
            print(f"\n[PROCESSING ANSWER {idx}]", ans)

            question_id = ans.get("question_id")

            if question_id not in questions:
                raise ValueError(f"Invalid question_id={question_id}")

            q = questions[question_id]
            q_type = q["question_type"]

            print(f"[DEBUG] Question {question_id} type:", q_type)

            # ---------- LIKERT ----------
            if q_type == "likert":
                option_id = ans.get("selected_option_id")
                print("[DEBUG] Selected option_id:", option_id)

                if option_id is None or option_id not in options:
                    raise ValueError(
                        f"Invalid selected_option_id={option_id} for question {question_id}"
                    )

                raw_score = options[option_id]["option_value"]
                max_score = q["max_score"]

                final_score = (
                    (max_score + 1) - raw_score
                    if q["is_reverse_scored"]
                    else raw_score
                )

                print(
                    "[DEBUG] Raw score:", raw_score,
                    "Max score:", max_score,
                    "Final score:", final_score
                )

                total_score += final_score
                max_possible_score += max_score

                mcq_rows.append({
                    "assessment_id": assessment_id,
                    "question_id": question_id,
                    "selected_option_id": option_id,
                    "raw_score": raw_score,
                    "final_score": final_score,
                })

            # ---------- OPEN TEXT ----------
            elif q_type == "open_text":
                text = (ans.get("answer_text") or "").strip()
                print("[DEBUG] Open text value:", repr(text))

                if not text:
                    raise ValueError(
                        f"Missing answer_text for question {question_id}"
                    )

                text_rows.append({
                    "assessment_id": assessment_id,
                    "question_id": question_id,
                    "answer_text": text,
                })

            else:
                raise ValueError(f"Unsupported question_type={q_type}")

        print("\n[DEBUG] MCQ rows to insert:", mcq_rows)
        print("[DEBUG] TEXT rows to insert:", text_rows)

        # -------------------------------------------------
        # 🔥 IDEMPOTENT FIX — CLEAR PREVIOUS ANSWERS
        # -------------------------------------------------
        try:
            admin.table("assessment_answers") \
                .delete() \
                .eq("assessment_id", assessment_id) \
                .execute()

            admin.table("assessment_text_answers") \
                .delete() \
                .eq("assessment_id", assessment_id) \
                .execute()

            print("[DEBUG] Previous answers cleared successfully")

        except Exception as db_err:
            print("[DB ERROR] Failed clearing previous answers:", db_err)
            raise

        # -------------------------------------------------
        # INSERT ANSWERS
        # -------------------------------------------------
        try:
            if mcq_rows:
                admin.table("assessment_answers").insert(mcq_rows).execute()

            if text_rows:
                admin.table("assessment_text_answers").insert(text_rows).execute()

            print("[DEBUG] Answers inserted successfully")

        except Exception as db_err:
            print("[DB ERROR] Failed inserting answers:", db_err)
            raise

        # -------------------------------------------------
        # FINAL SCORING
        # -------------------------------------------------
        normalized_score: Optional[float] = None
        pressure_level: Optional[str] = None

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

        # -------------------------------------------------
        # END EMOTION SESSION + AGGREGATE (BEST EFFORT)
        # -------------------------------------------------
        emotion_summary = None
        try:
            session = EmotionService.get_active_emotion_session(assessment_id)
            if session:
                EmotionService.end_emotion_session(session["id"])
                emotion_summary = EmotionService.aggregate_emotions(
                    session["id"]
                )
                print("[DEBUG] Emotion summary:", emotion_summary)
        except Exception as e:
            print("[WARN] Emotion aggregation failed:", e)

        # -------------------------------------------------
        # UPDATE ASSESSMENT
        # -------------------------------------------------
        admin.table("assessments").update({
            "completed_at": completed_at,
            "total_score": total_score,
            "normalized_score": normalized_score,
            "pressure_level": pressure_level,
        }).eq("id", assessment_id).eq("user_id", user_id).execute()

        print("================ SUBMIT DEBUG END =================\n")

        return {
            "assessment_id": assessment_id,
            "total_score": total_score,
            "normalized_score": normalized_score,
            "pressure_level": pressure_level,
            "completed_at": completed_at,
            "emotion_summary": emotion_summary,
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
            "expires_at": None,
        }
