from typing import Annotated

from pydantic import BaseModel, Field, StringConstraints

# A tag fits its column, and no real profile comes near the other two limits.
TagName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
SolvedCount = Annotated[int, Field(ge=0, le=100_000)]
MAX_TAGS = 500


class LeetCodeManualSubmission(BaseModel):
    """Payload for the manual fallback form (used when the unofficial
    LeetCode endpoint is broken). Keys are tag names/slugs, values are
    solved counts — e.g. {"dynamic-programming": 42, "array": 88}.
    """

    tag_counts: dict[TagName, SolvedCount] = Field(default_factory=dict, max_length=MAX_TAGS)