from app.services.evidence.scoring import gap_label_for_confidence, medium_floor

# From the one confidence table (evidence/scoring.py), so that it agrees with
# the skill gap's cut-offs.
REVIEW_THRESHOLD = medium_floor()


def flag_for_review(skill_name: str, confidence: float) -> dict | None:
    if confidence < REVIEW_THRESHOLD:
        return {"skill": skill_name, "confidence": confidence, "reason": "low evidence"}
    return None


def classify_match(confidence: float) -> str:
    """Have, partial or missing, by the one confidence table."""
    return gap_label_for_confidence(confidence)