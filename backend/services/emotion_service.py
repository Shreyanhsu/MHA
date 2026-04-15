from datetime import datetime
from typing import Dict, List, Optional
from database.supabase_client import get_supabase_admin
import logging

logger = logging.getLogger(__name__)

class EmotionService:
    # -------------------------------------------------
    # CREATE OR GET ACTIVE EMOTION SESSION
    # -------------------------------------------------
    @staticmethod
    def get_or_create_emotion_session(
        assessment_id: str,
        user_id: str,
    ) -> dict:
        admin = get_supabase_admin()

        # 1️⃣ Try existing active session
        res = (
            admin
            .table("emotion_sessions")
            .select("*")
            .eq("assessment_id", assessment_id)
            .is_("ended_at", None)
            .limit(1)
            .execute()
        )

        if res.data:
            return res.data[0]

        # 2️⃣ Create new session
        insert = (
            admin
            .table("emotion_sessions")
            .insert({
                "assessment_id": assessment_id,
                "user_id": user_id,
                "started_at": datetime.utcnow().isoformat(),
            })
            .execute()
        )

        return insert.data[0]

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
    # INSERT SNAPSHOTS (🔥 HARD SERIALIZATION FIX)
    # -------------------------------------------------
    @staticmethod
    def insert_snapshots(
        session_id: str,
        snapshots: List[dict],
    ) -> None:
        admin = get_supabase_admin()

        rows = []

        for s in snapshots:
            captured_at = s.get("timestamp") or s.get("captured_at")

            # 🚨 ABSOLUTE GUARANTEE — NEVER ALLOW datetime OBJECT
            if isinstance(captured_at, datetime):
                captured_at = captured_at.isoformat()

            rows.append({
                "emotion_session_id": session_id,
                "emotion_label": s["emotion"],
                "confidence": float(s["confidence"]),
                "captured_at": captured_at or datetime.utcnow().isoformat(),
            })

        if rows:
            logger.info(f"Inserting {len(rows)} snapshots into session {session_id}")
            admin.table("emotion_snapshots").insert(rows).execute()
            logger.debug(f"Successfully inserted {len(rows)} snapshots")

    # -------------------------------------------------
    # AGGREGATE CV EMOTIONS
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
