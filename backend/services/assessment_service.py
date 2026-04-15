from database.supabase_client import get_supabase_admin
from datetime import datetime
from typing import List, Dict, Any, Optional
from services.emotion_service import EmotionService
import json
import logging

logger = logging.getLogger(__name__)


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
            EmotionService.get_or_create_emotion_session(
                assessment_id=assessment_id,
                user_id=user_id
            )
            logger.info(f"Emotion session created for assessment {assessment_id}")
        except Exception as e:
            logger.warning(f"Emotion session creation failed: {str(e)}")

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

        logger.info(f"Submitting assessment {assessment_id} for user {user_id}")
        logger.debug(f"Answers payload: {json.dumps(answers)}")

        # -------------------------------------------------
        # LOAD QUESTIONS (ONLY THOSE ANSWERED)
        # -------------------------------------------------
        question_ids = [a["question_id"] for a in answers]

        logger.debug(f"Question IDs received: {question_ids}")

        questions_res = (
            admin
            .table("questions")
            .select("id, question_type, max_score, is_reverse_scored")
            .in_("id", question_ids)
            .execute()
        )

        questions = {q["id"]: q for q in (questions_res.data or [])}
        logger.debug(f"Questions found in DB: {list(questions.keys())}")

        # -------------------------------------------------
        # LOAD OPTIONS FOR LIKERT ANSWERS
        # -------------------------------------------------
        option_ids = [
            a["selected_option_id"]
            for a in answers
            if a.get("selected_option_id") is not None
        ]

        logger.debug(f"Option IDs received: {option_ids}")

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

        logger.debug(f"Options found in DB: {list(options.keys())}")

        mcq_rows = []
        text_rows = []

        total_score = 0
        max_possible_score = 0

        # -------------------------------------------------
        # PROCESS ANSWERS
        # -------------------------------------------------
        for idx, ans in enumerate(answers):
            logger.debug(f"Processing answer {idx}: {ans}")

            question_id = ans.get("question_id")

            if question_id not in questions:
                raise ValueError(f"Invalid question_id={question_id}")

            q = questions[question_id]
            q_type = q["question_type"]

            logger.debug(f"Question {question_id} type: {q_type}")

            # ---------- LIKERT ----------
            if q_type == "likert":
                option_id = ans.get("selected_option_id")
                logger.debug(f"Selected option_id: {option_id}")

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

                logger.debug(f"Raw score: {raw_score}, Max score: {max_score}, Final score: {final_score}")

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
                logger.debug(f"Open text value: {repr(text)}")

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

        logger.debug(f"MCQ rows to insert: {len(mcq_rows)}, TEXT rows: {len(text_rows)}")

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

            logger.debug("Previous answers cleared successfully")

        except Exception as db_err:
            logger.error(f"Failed clearing previous answers: {db_err}")
            raise

        # -------------------------------------------------
        # INSERT ANSWERS
        # -------------------------------------------------
        try:
            if mcq_rows:
                admin.table("assessment_answers").insert(mcq_rows).execute()

            if text_rows:
                admin.table("assessment_text_answers").insert(text_rows).execute()

            logger.debug("Answers inserted successfully")

        except Exception as db_err:
            logger.error(f"Failed inserting answers: {db_err}")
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
            # Get active emotion session for this assessment
            session = EmotionService.get_or_create_emotion_session(
                assessment_id=assessment_id,
                user_id=user_id
            )
            if session:
                EmotionService.end_emotion_session(session["id"])
                emotion_summary = EmotionService.aggregate_cv_emotions(
                    session["id"]
                )
                logger.info(f"Emotion summary generated: {emotion_summary}")
        except Exception as e:
            logger.warning(f"Emotion aggregation failed: {str(e)}")

        # -------------------------------------------------
        # UPDATE ASSESSMENT
        # -------------------------------------------------
        admin.table("assessments").update({
            "completed_at": completed_at,
            "total_score": total_score,
            "normalized_score": normalized_score,
            "pressure_level": pressure_level,
        }).eq("id", assessment_id).eq("user_id", user_id).execute()

        logger.info(f"Assessment {assessment_id} submitted successfully")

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

    # -------------------------------------------------
    # GET ASSESSMENT RESULTS
    # -------------------------------------------------
    @staticmethod
    def get_assessment_results(user_id: str, assessment_id: str):
        admin = get_supabase_admin()
        
        logger.info(f"[GET_RESULTS] Fetching results for assessment {assessment_id}, user {user_id}")

        # 1️⃣ Fetch assessment - ONLY 404 if truly missing
        try:
            assessment_res = (
                admin
                .table("assessments")
                .select("*")
                .eq("id", assessment_id)
                .eq("user_id", user_id)
                .single()
                .execute()
            )
        except Exception as e:
            logger.error(f"[GET_RESULTS] Assessment query failed: {str(e)}")
            raise Exception("Assessment not found")

        if not assessment_res.data:
            logger.error(f"[GET_RESULTS] Assessment {assessment_id} not found for user {user_id}")
            raise Exception("Assessment not found")

        assessment = assessment_res.data
        logger.info(f"[GET_RESULTS] Assessment found - completed_at: {assessment.get('completed_at')}")

        # Allow fetching results even if not completed (for debugging/partial results)
        if not assessment.get("completed_at"):
            logger.warning(f"[GET_RESULTS] Assessment {assessment_id} not completed yet, returning partial data")

        # 2️⃣ Fetch MCQ answers with questions and options (graceful failure)
        mcq_res = None
        try:
            mcq_res = (
                admin
                .table("assessment_answers")
                .select("""
                    question_id,
                    selected_option_id,
                    raw_score,
                    final_score,
                    questions!inner(question_text, category, question_type),
                    question_options!inner(option_text, option_value)
                """)
                .eq("assessment_id", assessment_id)
                .execute()
            )
            logger.info(f"[GET_RESULTS] Fetched {len(mcq_res.data or [])} MCQ answers")
        except Exception as e:
            logger.error(f"[GET_RESULTS] Failed to fetch MCQ answers: {str(e)}")
            mcq_res = type('obj', (object,), {'data': []})()

        # 3️⃣ Fetch text answers with questions (graceful failure)
        text_res = None
        try:
            text_res = (
                admin
                .table("assessment_text_answers")
                .select("""
                    question_id,
                    answer_text,
                    questions!inner(question_text, category, question_type)
                """)
                .eq("assessment_id", assessment_id)
                .execute()
            )
            logger.info(f"[GET_RESULTS] Fetched {len(text_res.data or [])} text answers")
        except Exception as e:
            logger.error(f"[GET_RESULTS] Failed to fetch text answers: {str(e)}")
            text_res = type('obj', (object,), {'data': []})()

        # 4️⃣ Fetch emotion summary
        emotion_summary = None
        try:
            session = EmotionService.get_or_create_emotion_session(
                assessment_id=assessment_id,
                user_id=user_id
            )
            if session and session.get("ended_at"):
                emotion_summary = EmotionService.aggregate_cv_emotions(session["id"])
        except Exception as e:
            logger.warning(f"Could not fetch emotion summary: {str(e)}")

        # 5️⃣ Build response (gracefully handle missing data)
        mcq_answers = []
        try:
            for ans in (mcq_res.data or []):
                try:
                    mcq_answers.append({
                        "question_id": ans.get("question_id"),
                        "question_text": ans.get("questions", {}).get("question_text", "Unknown"),
                        "category": ans.get("questions", {}).get("category", "Unknown"),
                        "selected_option": ans.get("question_options", {}).get("option_text", "Unknown"),
                        "raw_score": ans.get("raw_score", 0),
                        "final_score": ans.get("final_score", 0),
                    })
                except Exception as e:
                    logger.warning(f"[GET_RESULTS] Skipping malformed MCQ answer: {str(e)}")
        except Exception as e:
            logger.error(f"[GET_RESULTS] Error building MCQ answers: {str(e)}")

        text_answers = []
        try:
            for ans in (text_res.data or []):
                try:
                    text_answers.append({
                        "question_id": ans.get("question_id"),
                        "question_text": ans.get("questions", {}).get("question_text", "Unknown"),
                        "category": ans.get("questions", {}).get("category", "Unknown"),
                        "answer_text": ans.get("answer_text", ""),
                    })
                except Exception as e:
                    logger.warning(f"[GET_RESULTS] Skipping malformed text answer: {str(e)}")
        except Exception as e:
            logger.error(f"[GET_RESULTS] Error building text answers: {str(e)}")

        # Log summary
        logger.info(f"[GET_RESULTS] Returning {len(mcq_answers)} MCQ answers, {len(text_answers)} text answers")
        logger.info(f"[GET_RESULTS] Total score: {assessment.get('total_score')}, Pressure: {assessment.get('pressure_level')}")

        return {
            "assessment_id": assessment["id"],
            "completed_at": assessment.get("completed_at"),
            "total_score": assessment.get("total_score", 0),
            "normalized_score": assessment.get("normalized_score"),
            "pressure_level": assessment.get("pressure_level", "Unknown"),
            "mcq_answers": mcq_answers,
            "text_answers": text_answers,
            "emotion_summary": emotion_summary,
        }

    # -------------------------------------------------
    # GET ASSESSMENT HISTORY
    # -------------------------------------------------
    @staticmethod
    def get_assessment_history(user_id: str):
        admin = get_supabase_admin()

        res = (
            admin
            .table("assessments")
            .select("id, started_at, completed_at, normalized_score, pressure_level")
            .eq("user_id", user_id)
            .not_.is_("completed_at", None)
            .order("completed_at", desc=True)
            .execute()
        )

        return res.data or []
