# backend/app/schemas/company_intelligence.py
from pydantic import BaseModel


class CompanySignals(BaseModel):
    """Company culture by category, so a reader needn't guess what kind each line is.
    Every category defaults to empty, and stays empty rather than being padded when
    the description states nothing.
    """
    culture: list[str] = []
    values: list[str] = []
    work_environment: list[str] = []
    learning_development: list[str] = []
    diversity_inclusion: list[str] = []
    recognition: list[str] = []


class ExtractedCompanySignals(BaseModel):
    """The company half of the single extraction call: only what the job
    description itself states, never inferred.
    """
    industry: str | None = None
    # The company's business domains as stated or clearly implied (e.g. "Retail
    # Financial Services", "Lending"), distinct from "industry" (one short phrase)
    # and "products_mentioned" (named products). Empty if the text gives nothing
    # beyond the industry.
    domain: list[str] = []
    products_mentioned: list[str] = []
    technologies_mentioned: list[str] = []
    engineering_hints: list[str] = []
    company_signals: CompanySignals = CompanySignals()


class CompanyIntelligenceProfile(BaseModel):
    """Persisted Company Intelligence — 'how does this company hire and
    operate', independent of any specific role or candidate.
    """
    id: str | None = None
    company: str | None = None
    industry: str | None = None
    domain: list[str] = []
    products_mentioned: list[str] = []
    technologies_mentioned: list[str] = []
    engineering_hints: list[str] = []
    company_signals: CompanySignals = CompanySignals()
    source_text_hash: str = ""
    created_at: str | None = None