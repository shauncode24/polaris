"""The one definition of "improving" and "declining". github_insights.py uses it
for the trends saved on a sync snapshot, and weekly_brief.py reads those
saved values. Anything else that needs a trend should call this too.
"""
from typing import Literal

Trend = Literal["Improving", "Declining", "Unchanged"]


def compute_trend(current_value: float | int, previous_value: float | int) -> Trend:
    if current_value > previous_value:
        return "Improving"
    if current_value < previous_value:
        return "Declining"
    return "Unchanged"