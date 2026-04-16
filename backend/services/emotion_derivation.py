"""
Derive emotional state from questionnaire category scores.
Facial emotion is used only as a secondary confidence signal.
"""

from typing import Dict, List, Optional, Any
import logging

logger = logging.getLogger(__name__)

# ─── Map DB categories → 4 high-level categories ─────────────────────────────
CATEGORY_MAP: Dict[str, str] = {
    "mental_health":          "anxiety",
    "mental_health_reaction": "anxiety",
    "academic_pressure":      "mood",
    "academic_performance":   "mood",
    "social_support":         "social",
    "lifestyle":              "lifestyle",
    "protective_factors":     "lifestyle",
}

# All valid high-level categories
HIGH_LEVEL_CATEGORIES = ["anxiety", "mood", "social", "lifestyle"]

# ─── Pretty labels ────────────────────────────────────────────────────────────
CATEGORY_LABELS: Dict[str, str] = {
    "anxiety":   "Anxiety & Mental Health",
    "mood":      "Mood & Academic Stress",
    "social":    "Social Support",
    "lifestyle": "Lifestyle & Wellbeing",
}


def compute_category_scores(mcq_answers: List[Dict[str, Any]]) -> Dict[str, float]:
    """
    Aggregate MCQ answers into 4 high-level category average scores.
    Returns dict like {"anxiety": 3.5, "mood": 2.1, "social": 1.8, "lifestyle": 2.0}
    Scores are on the original 1-5 Likert scale (higher = more stress).
    """
    totals: Dict[str, float] = {}
    counts: Dict[str, int] = {}

    for ans in mcq_answers:
        raw_cat = ans.get("category", "")
        mapped = CATEGORY_MAP.get(raw_cat)
        if not mapped:
            logger.warning(f"Unmapped category '{raw_cat}' for question {ans.get('question_id')}")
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

    logger.info(f"[DERIVE] Category scores: {result}")
    return result


def derive_emotion(category_scores: Dict[str, float]) -> str:
    """
    Primary emotion derived from category averages (1-5 scale, higher = worse).
    """
    anxiety = category_scores.get("anxiety", 0)
    mood = category_scores.get("mood", 0)
    social = category_scores.get("social", 0)
    lifestyle = category_scores.get("lifestyle", 0)

    # High anxiety is the strongest signal
    if anxiety >= 4:
        return "anxious"
    # Low mood (but inverted: high score = bad mood on our scale)
    if mood >= 4:
        return "stressed"
    # Poor social support
    if social >= 4:
        return "isolated"
    # Poor lifestyle
    if lifestyle >= 4:
        return "fatigued"
    # Moderate distress
    if anxiety >= 3 or mood >= 3:
        return "worried"
    # Relatively stable
    return "stable"


def determine_risk_level(
    category_scores: Dict[str, float],
    normalized_score: Optional[float],
) -> str:
    """
    Risk level based on category scores and overall normalized score.
    """
    avg = sum(category_scores.values()) / max(len(category_scores), 1)

    if normalized_score is not None:
        if normalized_score >= 70 or avg >= 4:
            return "High"
        if normalized_score >= 40 or avg >= 3:
            return "Moderate"
        return "Low"

    # Fallback if no normalized score
    if avg >= 4:
        return "High"
    if avg >= 3:
        return "Moderate"
    return "Low"


def combine_with_facial(
    primary_emotion: str,
    confidence: float,
    facial_summary: Optional[Dict[str, float]],
) -> Dict[str, Any]:
    """
    Use facial emotion as a secondary signal to adjust confidence.
    Returns {"primary_emotion": ..., "confidence": ..., "facial_dominant": ...}
    """
    facial_dominant = None

    if facial_summary:
        # Find dominant facial emotion
        sorted_emotions = sorted(facial_summary.items(), key=lambda x: x[1], reverse=True)
        if sorted_emotions:
            facial_dominant = sorted_emotions[0][0]

            # Boost confidence if facial data agrees with derived emotion
            agreement_map = {
                "anxious":  ["fearful", "surprised"],
                "stressed": ["angry", "fearful", "disgusted"],
                "isolated": ["sad", "neutral"],
                "fatigued": ["sad", "neutral"],
                "worried":  ["fearful", "sad", "surprised"],
                "stable":   ["happy", "neutral"],
            }
            agreeing_facial = agreement_map.get(primary_emotion, [])
            if facial_dominant in agreeing_facial:
                confidence = min(confidence + 0.1, 1.0)
                logger.info(
                    f"[DERIVE] Facial '{facial_dominant}' agrees with '{primary_emotion}', "
                    f"confidence boosted to {confidence}"
                )
            elif facial_dominant in ["sad", "angry", "fearful"]:
                # Facial shows distress but derived says stable — lower confidence slightly
                if primary_emotion == "stable":
                    confidence = max(confidence - 0.1, 0.3)
                    logger.info(
                        f"[DERIVE] Facial '{facial_dominant}' contradicts 'stable', "
                        f"confidence reduced to {confidence}"
                    )

    return {
        "primary_emotion": primary_emotion,
        "confidence": round(confidence, 2),
        "facial_dominant": facial_dominant,
    }


def generate_insight(
    primary_emotion: str,
    category_scores: Dict[str, float],
    risk_level: str,
) -> str:
    """
    Generate a psychology-driven insight string from the analysis.
    """
    parts: List[str] = []

    # Lead with highest-scoring category
    sorted_cats = sorted(category_scores.items(), key=lambda x: x[1], reverse=True)
    if sorted_cats:
        top_cat, top_score = sorted_cats[0]
        top_label = CATEGORY_LABELS.get(top_cat, top_cat)

        if top_score >= 4:
            parts.append(f"Your responses indicate significant concerns in {top_label}.")
        elif top_score >= 3:
            parts.append(f"Your responses show moderate stress related to {top_label}.")
        else:
            parts.append(f"Your overall responses suggest a healthy state across categories.")

    # Add emotion-specific insight
    emotion_insights = {
        "anxious":  "You are showing signs of anxiety that may benefit from relaxation techniques or professional guidance.",
        "stressed": "Academic and performance pressure appears elevated. Consider time-management strategies and regular breaks.",
        "isolated": "Social connection seems limited. Reaching out to friends, family, or a counselor can provide meaningful support.",
        "fatigued": "Your lifestyle patterns suggest fatigue. Prioritizing sleep, nutrition, and physical activity can help restore balance.",
        "worried":  "Moderate worry is present. Mindfulness exercises and structured routines can help reduce uncertainty.",
        "stable":   "You appear emotionally stable. Continue maintaining your positive habits and self-care routines.",
    }
    insight_text = emotion_insights.get(primary_emotion, "")
    if insight_text:
        parts.append(insight_text)

    # Risk warning for high risk
    if risk_level == "High":
        parts.append("We strongly recommend speaking with a counselor or mental health professional.")

    return " ".join(parts)


def build_emotion_analysis(
    mcq_answers: List[Dict[str, Any]],
    normalized_score: Optional[float],
    facial_summary: Optional[Dict[str, float]] = None,
) -> Dict[str, Any]:
    """
    Main entry point: builds the full emotion analysis object from answers.
    Returns:
    {
        "category_scores": {"anxiety": 3.5, ...},
        "category_labels": {"anxiety": "Anxiety & Mental Health", ...},
        "primary_emotion": "anxious",
        "confidence": 0.8,
        "risk_level": "High",
        "insight": "...",
        "facial_dominant": "sad" | null
    }
    """
    category_scores = compute_category_scores(mcq_answers)
    primary_emotion = derive_emotion(category_scores)
    risk_level = determine_risk_level(category_scores, normalized_score)

    # Base confidence from score consistency
    base_confidence = 0.7
    combined = combine_with_facial(primary_emotion, base_confidence, facial_summary)

    insight = generate_insight(
        combined["primary_emotion"],
        category_scores,
        risk_level,
    )

    return {
        "category_scores": category_scores,
        "category_labels": CATEGORY_LABELS,
        "primary_emotion": combined["primary_emotion"],
        "confidence": combined["confidence"],
        "risk_level": risk_level,
        "insight": insight,
        "facial_dominant": combined["facial_dominant"],
    }
