from pydantic import BaseModel

from app.schemas.shared.limits import Name


class ExtractedExperience(BaseModel):
    role: Name | None = None
    company: Name | None = None
    start_date: str | None = None
    end_date: str | None = None
    stack: list[str] = []
    bullets: list[str] = []


class ExtractedProject(BaseModel):
    name: Name | None = None
    description: str | None = None
    stack: list[str] = []


class ExtractedEducation(BaseModel):
    institution: Name | None = None
    degree: Name | None = None
    field_of_study: Name | None = None
    start_date: str | None = None
    end_date: str | None = None
    is_current: bool = False
    details: list[str] = []  # GPA, honors, relevant coursework, etc. — free text lines


class ExtractionResult(BaseModel):
    experiences: list[ExtractedExperience] = []
    projects: list[ExtractedProject] = []
    education: list[ExtractedEducation] = []
    skills: list[str] = []