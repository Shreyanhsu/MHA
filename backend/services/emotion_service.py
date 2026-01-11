from datetime import datetime
from typing import Dict
from database.supabase_client import get_supabase_admin


class EmotionService:

    # -------------------------------------------------
    # GET ACTIVE EMOTION SESSION
    # -------------------------------------------------
    @staticmethod
    def get_active_emotion_session(assessment_id: str) -> dict | None:
        admin = get_supabase_admin()

        res = (
            admin
            .table("emotion_sessions")
            .select("*")
            .eq("assessment_id", assessment_id)
            .is_("ended_at", None)
            .limit(1)
            .execute()
        )

        if not res.data:
            return None

        return res.data[0]

    # -------------------------------------------------
    # END EMOTION SESSION
    # -------------------------------------------------
    @staticmethod
    def end_emotion_session(session_id: str) -> None:
        admin = get_supabase_admin()

        admin.table("emotion_sessions").update({
            "ended_at": datetime.utcnow().isoformat()
        }).eq("id", session_id).execute()

    # -------------------------------------------------
    # AGGREGATE CV EMOTIONS (AVERAGE CONFIDENCE)
    # -------------------------------------------------
    @staticmethod
    def aggregate_cv_emotions(session_id: str) -> Dict[str, float]:
        admin = get_supabase_admin()

        res = (
            admin
            .table("emotion_snapshots")
            .select("emotion_label, confidence")
            .eq("emotion_session_id", session_id)
            .execute()
        )

        totals: Dict[str, float] = {}
        counts: Dict[str, int] = {}

        for row in res.data or []:
            label = row["emotion_label"]
            confidence = float(row["confidence"])

            totals[label] = totals.get(label, 0.0) + confidence
            counts[label] = counts.get(label, 0) + 1

        return {
            label: round(totals[label] / counts[label], 4)
            for label in totals
            if counts[label] > 0
        }
