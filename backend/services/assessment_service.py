from database.supabase_client import get_supabase_admin
from datetime import datetime
from typing import List, Dict, Any, Optional
from services.emotion_service import EmotionService
from services.emotion_derivation import build_emotion_analysis
from services.scoring import compute_results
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
        facial_summary = None
        try:
            session = EmotionService.get_or_create_emotion_session(
                assessment_id=assessment_id,
                user_id=user_id
            )
            if session:
                EmotionService.end_emotion_session(session["id"])
                facial_summary = EmotionService.aggregate_cv_emotions(
                    session["id"]
                )
                logger.info(f"Facial summary generated: {facial_summary}")
        except Exception as e:
            logger.warning(f"Emotion aggregation failed: {str(e)}")

        # -------------------------------------------------
        # DERIVE EMOTION ANALYSIS FROM ANSWERS
        # -------------------------------------------------
        # Build answer dicts with category info for derivation
        answers_with_category = []
        for row in mcq_rows:
            q = questions.get(row["question_id"])
            cat = ""
            if q:
                # Need category — fetch it
                cat = q.get("category", "")
            answers_with_category.append({
                "question_id": row["question_id"],
                "final_score": row["final_score"],
                "category": cat,
            })

        # Fetch categories for the questions (we didn't select category earlier)
        if answers_with_category:
            cat_res = (
                admin
                .table("questions")
                .select("id, category")
                .in_("id", [a["question_id"] for a in answers_with_category])
                .execute()
            )
            cat_map = {q["id"]: q["category"] for q in (cat_res.data or [])}
            for a in answers_with_category:
                a["category"] = cat_map.get(a["question_id"], "")

        emotion_analysis = build_emotion_analysis(
            mcq_answers=answers_with_category,
            normalized_score=normalized_score,
            facial_summary=facial_summary,
        )
        logger.info(f"Emotion analysis: {emotion_analysis}")

        # -------------------------------------------------
        # COMPUTE CANONICAL RESULTS (scoring.py)
        # -------------------------------------------------
        computed = compute_results(
            mcq_answers=answers_with_category,
            normalized_score=normalized_score,
            pressure_level=pressure_level,
            total_score=total_score,
        )
        logger.info(f"Computed results (scoring v{computed.get('scoring_version')}): {list(computed.keys())}")

        # -------------------------------------------------
        # UPDATE ASSESSMENT (with computed_results cache)
        # -------------------------------------------------
        update_payload = {
            "completed_at": completed_at,
            "total_score": total_score,
            "normalized_score": normalized_score,
            "pressure_level": pressure_level,
        }

        # Store computed_results + raw answers JSONB if columns exist
        try:
            update_payload["computed_results"] = json.loads(json.dumps(computed))
            update_payload["last_computed_at"] = completed_at
            update_payload["answers"] = json.loads(json.dumps(answers))
        except Exception as e:
            logger.warning(f"Could not serialize computed_results: {e}")

        admin.table("assessments").update(
            update_payload
        ).eq("id", assessment_id).eq("user_id", user_id).execute()

        logger.info(f"Assessment {assessment_id} submitted successfully")

        return {
            "assessment_id": assessment_id,
            "total_score": total_score,
            "normalized_score": normalized_score,
            "pressure_level": pressure_level,
            "completed_at": completed_at,
            "emotion_summary": computed.get("emotion_summary"),
            "emotion_analysis": emotion_analysis,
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
    # GET ASSESSMENT RESULTS (with computed_results cache)
    # -------------------------------------------------
    @staticmethod
    def get_assessment_results(user_id: str, assessment_id: str):
        admin = get_supabase_admin()

        logger.info(f"[GET_RESULTS] Fetching results for assessment {assessment_id}, user {user_id}")

        # 1️⃣ Fetch assessment (single DB call) - ONLY 404 if truly missing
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
            raise Exception("Assessment not found")

        assessment = assessment_res.data
        logger.info(f"[GET_RESULTS] Assessment found - completed_at: {assessment.get('completed_at')}")

        if not assessment.get("completed_at"):
            logger.warning(f"[GET_RESULTS] Assessment {assessment_id} not completed yet, returning partial data")

        # 2️⃣ Check for cached computed_results — skip recomputation if present
        cached = assessment.get("computed_results")
        if cached and isinstance(cached, dict) and cached.get("scoring_version"):
            logger.info(f"[GET_RESULTS] Using cached computed_results (v{cached.get('scoring_version')})")
        else:
            cached = None

        # 3️⃣ Fetch answer display data (always needed for the results page)
        mcq_answers, text_answers = AssessmentService._fetch_answer_display_data(
            admin, assessment_id
        )

        # 4️⃣ Compute results if not cached
        if not cached:
            logger.info("[GET_RESULTS] No cached results — computing from answers")
            cached = AssessmentService._compute_and_cache(
                admin, assessment, assessment_id, user_id, mcq_answers
            )

        # 5️⃣ Build backward-compatible emotion_analysis from computed results
        emotion_analysis = {
            "category_scores": cached.get("category_scores", {}),
            "category_labels": cached.get("category_labels", {}),
            "primary_emotion": cached.get("primary_emotion", "stable"),
            "confidence": cached.get("confidence", 0.75),
            "risk_level": cached.get("risk_level", "Low"),
            "insight": (cached.get("insights") or [""])[0],
            "facial_dominant": None,
        }

        result = {
            "assessment_id": assessment["id"],
            "completed_at": assessment.get("completed_at"),
            "total_score": assessment.get("total_score", 0),
            "normalized_score": assessment.get("normalized_score"),
            "pressure_level": assessment.get("pressure_level"),
            "mcq_answers": mcq_answers,
            "text_answers": text_answers,
            # PRIMARY: derived from answers via scoring.py
            "category_scores": cached.get("category_scores", {}),
            "emotion_summary": cached.get("emotion_summary", {}),
            "insights": cached.get("insights", []),
            # BACKWARD COMPAT
            "emotion_analysis": emotion_analysis,
        }

        logger.info(f"[GET_RESULTS] ✅ Returning results with {len(mcq_answers)} MCQ, {len(text_answers)} text answers")
        return result

    # -------------------------------------------------
    # HELPER: Fetch answer display data (MCQ + text with question info)
    # -------------------------------------------------
    @staticmethod
    def _fetch_answer_display_data(admin, assessment_id: str):
        """Fetch MCQ and text answers with question/option display data."""

        # Fetch raw answer rows
        try:
            mcq_res = (
                admin.table("assessment_answers")
                .select("question_id, selected_option_id, raw_score, final_score")
                .eq("assessment_id", assessment_id)
                .execute()
            )
        except Exception as e:
            logger.error(f"[GET_RESULTS] Failed to fetch MCQ answers: {e}")
            mcq_res = type('obj', (object,), {'data': []})()

        try:
            text_res = (
                admin.table("assessment_text_answers")
                .select("question_id, answer_text")
                .eq("assessment_id", assessment_id)
                .execute()
            )
        except Exception as e:
            logger.error(f"[GET_RESULTS] Failed to fetch text answers: {e}")
            text_res = type('obj', (object,), {'data': []})()

        # Collect unique IDs for batch fetch
        question_ids = set()
        option_ids = set()
        for ans in (mcq_res.data or []):
            if ans.get("question_id"):
                question_ids.add(ans["question_id"])
            if ans.get("selected_option_id"):
                option_ids.add(ans["selected_option_id"])
        for ans in (text_res.data or []):
            if ans.get("question_id"):
                question_ids.add(ans["question_id"])

        # Batch fetch questions
        questions_map = {}
        if question_ids:
            try:
                questions_res = (
                    admin.table("questions")
                    .select("id, question_text, category, question_type")
                    .in_("id", list(question_ids))
                    .execute()
                )
                questions_map = {q["id"]: q for q in (questions_res.data or [])}
            except Exception as e:
                logger.error(f"[GET_RESULTS] Failed to fetch questions: {e}")

        # Batch fetch options
        options_map = {}
        if option_ids:
            try:
                options_res = (
                    admin.table("question_options")
                    .select("id, option_text, option_value")
                    .in_("id", list(option_ids))
                    .execute()
                )
                options_map = {opt["id"]: opt for opt in (options_res.data or [])}
            except Exception as e:
                logger.error(f"[GET_RESULTS] Failed to fetch options: {e}")

        # Build enriched MCQ answers
        mcq_answers = []
        for ans in (mcq_res.data or []):
            qid = ans.get("question_id")
            oid = ans.get("selected_option_id")
            q = questions_map.get(qid)
            o = options_map.get(oid)
            if not q:
                raise Exception(f"Question not found for ID: {qid}")
            if not o:
                raise Exception(f"Option not found for ID: {oid}")
            mcq_answers.append({
                "question_id": qid,
                "question_text": q["question_text"],
                "category": q["category"],
                "selected_option": o["option_text"],
                "raw_score": ans.get("raw_score", 0),
                "final_score": ans.get("final_score", 0),
            })

        # Build enriched text answers
        text_answers = []
        for ans in (text_res.data or []):
            qid = ans.get("question_id")
            q = questions_map.get(qid)
            if not q:
                raise Exception(f"Question not found for ID: {qid}")
            text_answers.append({
                "question_id": qid,
                "question_text": q["question_text"],
                "category": q["category"],
                "answer_text": ans.get("answer_text", ""),
            })

        logger.info(f"[GET_RESULTS] Fetched {len(mcq_answers)} MCQ, {len(text_answers)} text answers")
        return mcq_answers, text_answers

    # -------------------------------------------------
    # HELPER: Compute results from answers and cache them
    # -------------------------------------------------
    @staticmethod
    def _compute_and_cache(admin, assessment, assessment_id, user_id, mcq_answers):
        """Compute results from MCQ answers and cache in assessments table."""

        computed = compute_results(
            mcq_answers=mcq_answers,
            normalized_score=assessment.get("normalized_score"),
            pressure_level=assessment.get("pressure_level"),
            total_score=assessment.get("total_score"),
        )
        logger.info(f"[GET_RESULTS] Computed results (v{computed.get('scoring_version')})")

        # Attempt to cache in DB (graceful if columns don't exist yet)
        try:
            admin.table("assessments").update({
                "computed_results": json.loads(json.dumps(computed)),
                "last_computed_at": datetime.utcnow().isoformat(),
            }).eq("id", assessment_id).eq("user_id", user_id).execute()
            logger.info("[GET_RESULTS] Cached computed_results in DB")
        except Exception as e:
            logger.warning(f"[GET_RESULTS] Could not cache computed_results: {e}")

        return computed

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
