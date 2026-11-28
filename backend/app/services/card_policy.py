"""Card stage, representative emotion, tie-breaking, and card-key policy (CARD-01)."""

from backend.app.ml.intake import EMOTION_IDS, ModelIntakeError, validate_probabilities

CARD_POLICY_VERSION = "card-stage-30-60-90-v1"
STAGE_2_THRESHOLD = 0.6
STAGE_3_THRESHOLD = 0.9


def evaluate_card(probabilities: object) -> dict[str, object]:
    """Match the frontend's empty card and three stage thresholds."""
    probs = validate_probabilities(probabilities)
    dominant_ratio = max(probs.values())

    if dominant_ratio >= STAGE_3_THRESHOLD:
        stage = 3
    elif dominant_ratio >= STAGE_2_THRESHOLD:
        stage = 2
    elif dominant_ratio >= 0.3:
        stage = 1
    else:
        stage = None

    ties = [emotion_id for emotion_id in EMOTION_IDS if probs[emotion_id] == dominant_ratio]
    dominant_emotion = ties[0]
    return {
        "dominant_emotion": dominant_emotion,
        "dominant_ratio": dominant_ratio,
        "ties": ties,
        "card_stage": stage,
        "card_key": f"{dominant_emotion}:{stage}" if stage is not None else None,
        "card_policy_version": CARD_POLICY_VERSION,
    }
