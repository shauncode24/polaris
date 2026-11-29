"""What the resume checks make of a resume's bullets. The numbers were recorded
before the ways of splitting bullets were merged into one.
"""
import re
from datetime import date, datetime
from pathlib import Path
from types import SimpleNamespace as NS

import pytest

from app.services.resume.analysis.ats_scorer_v2 import analyze_ats_v2
from app.services.resume.analysis.content import analyze_content
from app.services.resume.analysis.metrics import analyze_metrics
from app.services.resume.bullet_analysis import build_bullet_units

EXPERIENCES = [
    NS(id=1, role="Backend Intern", company="Northwind", stack=["python"],
       start_date=date(2025, 5, 1), end_date=date(2025, 8, 1), bullets=[
           "Built an API in Python that serves 4,000 requests a day",
           "Responsible for the deployment pipeline of the whole team",
       ]),
    NS(id=2, role="Teaching Assistant", company="State University", stack=[],
       start_date=date(2024, 1, 1), end_date=date(2024, 6, 1),
       bullets=["Helped students debug their coursework", "   "]),
]
PROJECTS = [
    NS(id=3, name="Ledger", stack=["go"], created_at=datetime(2025, 1, 1), description=(
        "- Designed a ledger service in Go handling 10k writes an hour\n"
        "• Reporting was added for monthly statements\n\n"
        "Cut build times by 30% with Docker layer caching")),
]
TEXT = "\n".join([
    "Priya Raman", "priya@example.com  +91 98765 43210  github.com/priya", "Experience",
    *[b for e in EXPERIENCES for b in e.bullets], "Projects", PROJECTS[0].description,
    "Education", "State University", "Skills", "Python, Go, Docker, PostgreSQL",
])
BULLETS = [
    "Built an API in Python that serves 4,000 requests a day",
    "Responsible for the deployment pipeline of the whole team",
    "Helped students debug their coursework",
    "Designed a ledger service in Go handling 10k writes an hour",
    "Reporting was added for monthly statements",
    "Cut build times by 30% with Docker layer caching",
]


def texts(experiences=EXPERIENCES, projects=PROJECTS) -> list[str]:
    return [unit["text"] for unit in build_bullet_units(experiences, projects)]


def test_each_stated_line_is_a_bullet_without_its_mark():
    assert texts() == BULLETS


def test_the_ats_score():
    assert analyze_ats_v2(TEXT, EXPERIENCES, PROJECTS, [NS()]) == {
        "score": 80,
        "module_scores": {"parsing": 93, "completeness": 94, "content_quality": 49, "structure": 100,
                          "keywords": 70, "professionalism": 80},
        "warnings": [{"type": "missing_linkedin", "severity": "low",
                      "detail": "Missing LinkedIn profile link."}],
    }


def test_the_content_check():
    found = analyze_content(texts())
    assert {key: found[key] for key in found if key != "flagged_bullets"} == {
        "score": 72, "total_bullets": 6, "flagged_count": 3, "strong_verb_count": 2, "strong_verb_pct": 33,
        "filler_count": 0,
        "issue_type_counts": {"missing_metric": 3, "weak_verb": 2, "passive_voice": 1},
    }
    assert [(b["text"], b["issues"]) for b in found["flagged_bullets"]] == [
        (BULLETS[1], ["missing_metric", "weak_verb"]),
        (BULLETS[2], ["missing_metric", "weak_verb"]),
        (BULLETS[4], ["missing_metric", "passive_voice"]),
    ]


def test_the_metrics_check():
    assert analyze_metrics(texts()) == {
        "score": 84, "metric_density": 50, "bullets_with_metrics": 3, "bullets_without_metrics": 3,
        "total_bullets": 6,
    }


# --- one definition, for every check -----------------------------------------

def project(description) -> NS:
    return NS(id=9, name="P", stack=[], created_at=None, description=description)


@pytest.mark.parametrize("line, bullet", [
    ("- Built it", "Built it"),
    ("* Built it", "Built it"),
    ("•Built it", "Built it"),
    ("▪  Built it", "Built it"),
    ("2. Built it", "Built it"),
    ("  Built it  ", "Built it"),
    ("-5% error rate after the fix", "-5% error rate after the fix"),
    ("3x faster builds", "3x faster builds"),
])
def test_a_mark_is_removed_and_nothing_else(line, bullet):
    assert texts([], [project(line)]) == [bullet]


def test_every_check_counts_the_same_bullets():
    """Short lines too: before, some checks dropped them and others didn't."""
    experience = NS(id=4, role="R", company="C", stack=[], bullets=["Ran QA", "", "  "])
    listed = project("ok\n\n- Built a service that handles 200 requests a second\n")

    bullets = texts([experience], [listed])

    assert bullets == ["Ran QA", "ok", "Built a service that handles 200 requests a second"]
    assert analyze_content(bullets)["total_bullets"] == analyze_metrics(bullets)["total_bullets"] == 3
    ids = [unit["bullet_id"] for unit in build_bullet_units([experience], [listed])]
    assert ids == ["exp_4_0", "proj_9_0", "proj_9_2"]  # numbered as listed, as a tailored resume cites them


def test_the_numbers_match_the_ones_a_tailored_resume_cites():
    from app.services.resume.sources import description_lines

    listed = project("- First point\n\n•Second point")
    for unit in build_bullet_units([], [listed]):
        number = int(unit["bullet_id"].rsplit("_", 1)[1])
        assert description_lines(listed.description)[number].strip() == unit["text"]


def test_only_one_module_talks_to_the_model():
    app = Path(__file__).resolve().parents[1] / "app"
    callers = [
        path.relative_to(app).as_posix() for path in app.rglob("*.py")
        if re.search(r"chat_completion\(|\.completions\.create\(", path.read_text(encoding="utf-8"))
    ]
    assert callers == ["core/llm.py"]
