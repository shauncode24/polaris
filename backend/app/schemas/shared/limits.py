"""Lengths for text from a model reply that is saved in a database column. A
longer value is cut: refusing the whole reply would lose everything else in it.
"""
from typing import Annotated

from pydantic import AfterValidator

NAME_LENGTH = 255

# A role, company, project, school or degree.
Name = Annotated[str, AfterValidator(lambda text: text[:NAME_LENGTH])]
