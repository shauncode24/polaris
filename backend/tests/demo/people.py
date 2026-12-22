"""Asha Rao, the made-up user of the design brief, with her sources and jobs."""
from datetime import datetime, timedelta, timezone

EMAIL = "asha.rao@example.com"
PASSWORD = "a-demo-password"

RESUME_LINES = [
    "Asha Rao", "asha.rao@example.com", "+91 98765 43210", "Experience",
    "Backend Intern, Brightline, Jun 2025 - Aug 2025",
    "Built REST APIs in Python and FastAPI for the billing team.",
    "Cut report generation from 40 seconds to 6 by adding PostgreSQL indexes.",
    "Worked on the API and made it faster.",
    "Teaching Assistant, Westfield Institute, Jan 2026 - Present",
    "Helped 60 students with Python assignments.",
    "Projects", "ledger-api: A double-entry ledger service in Python, FastAPI and PostgreSQL, run with Docker and Redis.",
    "Campus Events Portal: A React site where societies publish events.",
    "Education", "B.Tech, Computer Science, Westfield Institute of Technology, 2023 - 2027",
    "Skills", "Python, FastAPI, PostgreSQL, Docker, React, Git, Redis",
]

RESUME = {
    "experiences": [
        {"role": "Backend Intern", "company": "Brightline", "start_date": "Jun 2025", "end_date": "Aug 2025",
         "stack": ["Python", "FastAPI", "PostgreSQL"], "bullets": RESUME_LINES[5:8]},
        {"role": "Teaching Assistant", "company": "Westfield Institute", "start_date": "Jan 2026", "end_date": "Present",
         "stack": ["Python"], "bullets": [RESUME_LINES[9]]},
    ],
    "projects": [
        {"name": "ledger-api", "stack": ["Python", "FastAPI", "PostgreSQL", "Docker", "Redis"],
         "description": "Built a double-entry ledger service in Python and FastAPI."},
        {"name": "Campus Events Portal", "stack": ["React"],
         "description": "Built a React site where societies publish events."},
    ],
    "education": [{"institution": "Westfield Institute of Technology", "degree": "B.Tech",
                   "field_of_study": "Computer Science", "start_date": "2023", "end_date": "2027", "details": []}],
    "skills": ["Python", "FastAPI", "PostgreSQL", "Docker", "React", "Git", "Redis"],
}

LINKEDIN_TEXT = "Backend-leaning computer science student. Volunteer mentor at Code Circle. Skills: Python, Git."
LINKEDIN = {
    "headline": "Backend-leaning computer science student",
    "experience": [{"role": "Volunteer Mentor", "company": "Code Circle", "date_range": "Mar 2024 - Dec 2024",
                    "bullets": ["Ran weekly Git workshops for beginners."]}],
    "education": [], "skills": ["Python", "Git"], "achievements": [],
}


def _skills(*names, signal="not_specified"):
    return [{"skill": name, "proficiency_signal": signal} for name in names]


def _made_up_job(role, company, location, years, required, implied, nice, topics, industry, work) -> dict:
    return {
        "job": {
            "role": role, "company": company, "job_purpose": f"Build and run the services behind {industry.lower()}.",
            "role_identity": {"title": role, "location": location, "department": "Engineering",
                              "employment_type": "Full-time"},
            "required_skills": _skills(*required, signal="hands_on"),
            "implicit_skills": [{"skill": name, "evidence": work[0], "confidence": "medium"} for name in implied],
            "nice_to_have": _skills(*nice), "architecture_topics": topics, "responsibilities": work,
            "qualification_requirements": {
                "education": ["A degree in computer science or similar experience"], "eligibility": [],
                "experience": {"raw": f"{years}+ years of experience", "minimum_years": years,
                               "experience_type": "professional", "proficiency_signal": "hands_on"}},
        },
        "company": {"industry": industry, "domain": [industry], "products_mentioned": [f"{company} Cloud"],
                    "engineering_hints": ["Small teams own what they run"],
                    "company_signals": {"values": ["Clear writing"], "work_environment": ["Hybrid"],
                                        "learning_development": ["A yearly learning budget"]}},
    }


JOBS = {
    "Northwind Labs": _made_up_job(
        "Backend Engineer", "Northwind Labs", "Pune", 1, ["Python", "PostgreSQL", "FastAPI", "Kubernetes"],
        ["Docker"], ["Kafka", "GraphQL"], ["Scalability", "Event-driven design"], "Logistics software",
        ["Build and run REST APIs in Python", "Design PostgreSQL schemas", "Take part in on-call"]),
    "Cobalt Systems": _made_up_job(
        "Platform Engineer", "Cobalt Systems", "Remote", 3, ["Docker", "Kubernetes", "Terraform", "Python"],
        ["Git"], ["Go"], ["Reliability"], "Cloud infrastructure",
        ["Run the deployment platform", "Automate cluster upgrades"]),
    "Juniper Health": _made_up_job(
        "Full-Stack Developer", "Juniper Health", "Bengaluru", 2, ["React", "TypeScript", "Node.js", "PostgreSQL"],
        ["Git"], ["GraphQL"], ["Accessibility"], "Health records",
        ["Build patient-facing pages in React", "Write the APIs behind them"]),
}


def job_text(company: str) -> str:
    job = JOBS[company]["job"]
    skills = ", ".join(item["skill"] for item in job["required_skills"])
    implied = ", ".join(item["skill"] for item in job["implicit_skills"])
    nice = ", ".join(item["skill"] for item in job["nice_to_have"])
    return (
        f"{job['role']} at {company}, {job['role_identity']['location']}. {'. '.join(job['responsibilities'])}. "
        f"We ask for {job['qualification_requirements']['experience']['raw']} and hands-on {skills}. "
        f"You will also use {implied}. {nice} would be a plus. Topics: {', '.join(job['architecture_topics'])}."
    )


LEETCODE = {
    "tag_counts": {"array": 78, "hash-table": 41, "string": 36, "two-pointers": 22, "binary-search": 14,
                   "tree": 18, "graph": 5, "dynamic-programming": 9, "stack": 12},
    "tag_difficulty_tier": {"array": "fundamental", "dynamic-programming": "advanced", "graph": "intermediate"},
    "total_solved": 214, "easy": 112, "medium": 88, "hard": 14, "contest_rating": 1520.0, "global_ranking": 182000,
    "attended_contests_count": 6, "active_days_last_30": 17, "submissions_last_30": 58, "longest_streak": 21,
    "current_streak": 9, "longest_gap_days": 6,
}

_NOW = datetime.now(timezone.utc)


def _ago(days: int) -> str:
    return (_NOW - timedelta(days=days)).isoformat()


REPOS = [
    {"name": "ledger-api", "description": "A double-entry ledger service", "topics": ["fastapi", "postgresql"],
     "stargazers_count": 14, "forks_count": 2, "size": 4200, "created_at": _ago(400), "pushed_at": _ago(2),
     "html_url": "https://github.com/asharao-dev/ledger-api"},
    {"name": "study-planner", "description": "Plans revision around exam dates", "topics": ["react"],
     "stargazers_count": 3, "size": 1800, "created_at": _ago(200), "pushed_at": _ago(20),
     "html_url": "https://github.com/asharao-dev/study-planner"},
    {"name": "pixel-sort", "description": None, "topics": [], "size": 60, "created_at": _ago(900),
     "pushed_at": _ago(700), "private": True, "html_url": "https://github.com/asharao-dev/pixel-sort"},
]
LANGUAGES = {
    "ledger-api": {"Python": 92000, "Dockerfile": 900}, "study-planner": {"JavaScript": 41000, "CSS": 9000},
    "pixel-sort": {"Python": 2100},
}
COMMITS = {"ledger-api": 23, "study-planner": 7, "pixel-sort": 0}
FILES = {
    "ledger-api": ["app/main.py", "app/services/posting.py", "app/models/entry.py", "tests/test_posting.py"],
    "study-planner": ["src/App.jsx", "src/api.js"], "pixel-sort": ["sort.py"],
}
REQUIREMENTS = {"ledger-api": "fastapi\nsqlalchemy\npsycopg2\npytest\n"}
