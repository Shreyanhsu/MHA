"""
Scoring service: Computes assessment results from answers.
This is the PRIMARY scoring system — webcam/facial data is OPTIONAL.

Usage:
    from services.scoring import compute_results
    results = compute_results(mcq_answers, normalized_score, pressure_level, total_score)
"""

from typing import Dict, List, Any, Optional
import logging

logger = logging.getLogger(__name__)

SCORING_VERSION = 1

# ─── Category mapping (DB categories → 4 high-level categories) ───────────────

CATEGORY_MAP: Dict[str, str] = {
    "mental_health":          "anxiety",
    "mental_health_reaction": "anxiety",
    "academic_pressure":      "mood",
    "academic_performance":   "mood",
    "social_support":         "social",
    "lifestyle":              "lifestyle",
    "protective_factors":     "lifestyle",
    "behavioral":             "anxiety",
    "open_ended":             "social",
}

HIGH_LEVEL_CATEGORIES = ["anxiety", "mood", "social", "lifestyle"]

CATEGORY_LABELS: Dict[str, str] = {
    "anxiety":   "Anxiety & Mental Health",
    "mood":      "Mood & Academic Stress",
    "social":    "Social Support",
    "lifestyle": "Lifestyle & Wellbeing",
}

# ─── Category → emotion label mapping ─────────────────────────────────────────

CATEGORY_EMOTION_MAP: Dict[str, str] = {
    "anxiety":   "anxious",
    "mood":      "low_mood",
    "social":    "isolated",
    "lifestyle": "overwhelmed",
}

# ─── Emotion-specific insight text ─────────────────────────────────────────────

EMOTION_INSIGHT_TEXT: Dict[str, str] = {
    "anxious":     "You are showing signs of anxiety that may benefit from relaxation techniques or professional guidance.",
    "low_mood":    "Academic and performance pressure appears elevated. Consider time-management strategies and regular breaks.",
    "isolated":    "Social connection seems limited. Reaching out to friends, family, or a counselor can provide meaningful support.",
    "overwhelmed": "Your lifestyle patterns suggest fatigue. Prioritizing sleep, nutrition, and physical activity can help restore balance.",
}


# ─── Internal helpers (O(n) complexity) ────────────────────────────────────────

def _compute_category_scores(mcq_answers: List[Dict[str, Any]]) -> Dict[str, float]:
    """Aggregate MCQ answers into high-level category average scores (1-5 scale)."""
    totals: Dict[str, float] = {}
    counts: Dict[str, int] = {}

    for ans in mcq_answers:
        raw_cat = ans.get("category", "")
        mapped = CATEGORY_MAP.get(raw_cat)
        if not mapped:
            continue
        score = ans.get("final_score", 0)
        totals[mapped] = totals.get(mapped, 0.0) + score
        counts[mapped] = counts.get(mapped, 0) + 1

    result: Dict[str, float] = {}
    for cat in HIGH_LEVEL_CATEGORIES:
        if counts.get(cat, 0) > 0:
            result[cat] = round(totals[cat] / counts[cat], 2)
        else:
            result[cat] = 0.0
    return result


def _derive_emotion_summary(
    category_scores: Dict[str, float],
) -> Dict[str, Dict[str, Any]]:
    """
    Derive emotion states with intensity levels from category scores.
    Returns: {"anxious": {"intensity": "high", "score": 3.5, "category": "anxiety", "label": "..."}, ...}
    """
    summary: Dict[str, Dict[str, Any]] = {}
    for cat, emotion in CATEGORY_EMOTION_MAP.items():
        score = category_scores.get(cat, 0.0)
        if score >= 3:
            intensity = "high"
        elif score >= 2:
            intensity = "moderate"
        else:
            intensity = "low"
        summary[emotion] = {
            "intensity": intensity,
            "score": score,
            "category": cat,
            "label": CATEGORY_LABELS.get(cat, cat),
        }
    return summary


def _derive_primary_emotion(category_scores: Dict[str, float]) -> str:
    """Single dominant emotion derived from category averages."""
    anxiety = category_scores.get("anxiety", 0)
    mood = category_scores.get("mood", 0)
    social = category_scores.get("social", 0)
    lifestyle = category_scores.get("lifestyle", 0)

    if anxiety >= 4:
        return "anxious"
    if mood >= 4:
        return "stressed"
    if social >= 4:
        return "isolated"
    if lifestyle >= 4:
        return "fatigued"
    if anxiety >= 3 or mood >= 3:
        return "worried"
    return "stable"


def _determine_risk_level(
    category_scores: Dict[str, float],
    normalized_score: Optional[float],
) -> str:
    """Risk level based on category scores and overall normalized score."""
    avg = sum(category_scores.values()) / max(len(category_scores), 1)
    if normalized_score is not None:
        if normalized_score >= 70 or avg >= 4:
            return "High"
        if normalized_score >= 40 or avg >= 3:
            return "Moderate"
        return "Low"
    if avg >= 4:
        return "High"
    if avg >= 3:
        return "Moderate"
    return "Low"


def _generate_insights(
    category_scores: Dict[str, float],
    emotion_summary: Dict[str, Dict[str, Any]],
    normalized_score: Optional[float],
) -> List[str]:
    """Generate actionable insight strings from scores and emotions."""
    insights: List[str] = []

    # Lead with highest-scoring category
    sorted_cats = sorted(category_scores.items(), key=lambda x: x[1], reverse=True)
    if sorted_cats:
        top_cat, top_score = sorted_cats[0]
        top_label = CATEGORY_LABELS.get(top_cat, top_cat)
        if top_score >= 4:
            insights.append(f"Your responses indicate significant concerns in {top_label}.")
        elif top_score >= 3:
            insights.append(f"Your responses show moderate stress related to {top_label}.")
        else:
            insights.append("Your overall responses suggest a healthy state across categories.")

    # Emotion-specific insights for elevated emotions
    for emotion, data in emotion_summary.items():
        if data["intensity"] in ("high", "moderate"):
            text = EMOTION_INSIGHT_TEXT.get(emotion)
            if text:
                insights.append(text)

    # Risk warning
    if normalized_score is not None and normalized_score >= 70:
        insights.append(
            "We strongly recommend speaking with a counselor or mental health professional."
        )

    if not insights:
        insights.append(
            "You appear emotionally stable. Continue maintaining your positive habits and self-care routines."
        )

    return insights


# ─── PUBLIC API ────────────────────────────────────────────────────────────────

def compute_results(
    mcq_answers: List[Dict[str, Any]],
    normalized_score: Optional[float] = None,
    pressure_level: Optional[str] = None,
    total_score: Optional[int] = None,
) -> Dict[str, Any]:
    """
    Main entry point: computes full assessment results from scored answers.

    Args:
        mcq_answers:      List of {"question_id", "final_score", "category", ...}
        normalized_score:  Pre-computed normalized score (0-100)
        pressure_level:    Pre-computed pressure level ("low"/"moderate"/"high")
        total_score:       Pre-computed raw total score

    Returns:
        {
            "category_scores":  {"anxiety": 3.5, "mood": 2.1, ...},
            "category_labels":  {"anxiety": "Anxiety & Mental Health", ...},
            "emotion_summary":  {"anxious": {"intensity": "high", "score": 3.5, ...}, ...},
            "primary_emotion":  "anxious",
            "risk_level":       "High",
            "confidence":       0.75,
            "insights":         ["...", "..."],
            "normalized_score": 65.0,
            "pressure_level":   "moderate",
            "total_score":      42,
            "scoring_version":  1,
        }
    """
    category_scores = _compute_category_scores(mcq_answers)
    emotion_summary = _derive_emotion_summary(category_scores)
    primary_emotion = _derive_primary_emotion(category_scores)
    risk_level = _determine_risk_level(category_scores, normalized_score)
    insights = _generate_insights(category_scores, emotion_summary, normalized_score)

    # Base confidence from answer-only derivation
    confidence = 0.75

    logger.info(
        f"[SCORING] v{SCORING_VERSION} | categories={category_scores} | "
        f"primary={primary_emotion} | risk={risk_level}"
    )

    return {
        "category_scores": category_scores,
        "category_labels": dict(CATEGORY_LABELS),
        "emotion_summary": emotion_summary,
        "primary_emotion": primary_emotion,
        "risk_level": risk_level,
        "confidence": confidence,
        "insights": insights,
        "normalized_score": normalized_score,
        "pressure_level": pressure_level,
        "total_score": total_score,
        "scoring_version": SCORING_VERSION,
    }
