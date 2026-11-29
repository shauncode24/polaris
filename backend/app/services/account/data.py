"""Everything held about one user: which rows are theirs, a copy of them, and
removing them all.

The tables come from the models, so a new one with a `user_id` is covered
without being listed here. One with neither a `user_id` nor an entry below
fails a test.
"""
import asyncio
import io
import json
import zipfile
from datetime import datetime, timezone

from fastapi.encoders import jsonable_encoder
from sqlalchemy import Table, delete, select
from sqlalchemy.ext.asyncio import AsyncSession

import app.models  # noqa: F401 (registers every table)
from app.core.database import Base

# Nothing in these says whose it is: skill and capability names, and model answers
# cached by the text asked about. Every user's data draws on them, so they stay.
SHARED = {"skills", "capabilities", "skill_aliases", "competency_tag_cache"}
# Rows without a user_id, which belong to whoever owns the row they point at.
OWNED_THROUGH = {
    "interview_questions": ("kit_id", "interview_kits"),
    "project_skills": ("project_id", "projects"),
    "project_capabilities": ("project_id", "projects"),
}

# Left out of a copy: how the app works rather than what it knows (sign-ins,
# results held for a waiting page, cached readings of repositories).
NOT_EXPORTED = {"auth_sessions", "background_jobs", "github_repo_analysis_cache"}
# Never handed out, even to their owner.
SECRET_COLUMNS = {"password_hash", "github_token"}
# The uploaded files, which go into the copy as files.
FILE_TABLE, FILE_COLUMN = "resumes", "raw_bytes"
# Columns that point at a shared name, and what the name is called in the copy.
SHARED_NAMES = {"skill_id": ("skills", "canonical_name", "skill"),
                "capability_id": ("capabilities", "name", "capability")}


def user_tables() -> list[Table]:
    """The tables holding users' data, each after the tables it points at."""
    return [table for table in Base.metadata.sorted_tables if table.name not in SHARED]


def rows_of(table: Table, user_id):
    """The condition that picks out a user's rows."""
    if table.name == "users":
        return table.c.id == user_id
    if "user_id" in table.c:
        return table.c.user_id == user_id
    column, parent_name = OWNED_THROUGH[table.name]
    parent = Base.metadata.tables[parent_name]
    return table.c[column].in_(select(parent.c.id).where(parent.c.user_id == user_id))


async def delete_account(db: AsyncSession, user_id) -> None:
    """Removes the user and every row of theirs, all at once or not at all."""
    users, projects = Base.metadata.tables["users"], Base.metadata.tables["projects"]
    # Locked first: whatever would add a row pointing at the user, or at one of
    # their projects (some rows point only there), waits, and then fails.
    await db.execute(select(users.c.id).where(users.c.id == user_id).with_for_update())
    await db.execute(select(projects.c.id).where(projects.c.user_id == user_id).with_for_update())
    for table in reversed(user_tables()):  # rows before the rows they point at
        await db.execute(delete(table).where(rows_of(table, user_id)))
    await db.commit()


async def _add_shared_names(db: AsyncSession, rows: list[dict]) -> None:
    for column, (table_name, name_column, key) in SHARED_NAMES.items():
        wanted = {row[column] for row in rows if row.get(column)}
        if not wanted:
            continue
        table = Base.metadata.tables[table_name]
        found = await db.execute(select(table.c.id, table.c[name_column]).where(table.c.id.in_(wanted)))
        names = dict(found.all())
        for row in rows:
            if column in row:
                row[key] = names.get(row[column])


def _zip(records: dict, files: dict[str, bytes]) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w", zipfile.ZIP_DEFLATED) as archive:
        archive.writestr("data.json", json.dumps(records, indent=2, ensure_ascii=False))
        for name, content in files.items():
            archive.writestr(name, content)
    return buffer.getvalue()


async def export_account(db: AsyncSession, user_id) -> bytes:
    """A zip of the user's records (data.json) and the files they uploaded."""
    records: dict[str, list[dict]] = {}
    for table in user_tables():
        if table.name in NOT_EXPORTED:
            continue
        columns = [
            column for column in table.columns
            if column.name not in SECRET_COLUMNS | {FILE_COLUMN}
        ]
        result = await db.execute(select(*columns).where(rows_of(table, user_id)))
        rows = [dict(row._mapping) for row in result]
        await _add_shared_names(db, rows)
        records[table.name] = rows

    resumes = Base.metadata.tables[FILE_TABLE]
    stored = await db.execute(
        select(resumes.c.id, resumes.c[FILE_COLUMN])
        .where(rows_of(resumes, user_id), resumes.c[FILE_COLUMN].is_not(None))
    )
    # Named by id: the name a file was uploaded under isn't safe as a path.
    files = {f"resumes/{resume_id}.pdf": content for resume_id, content in stored}
    for row in records[FILE_TABLE]:
        name = f"resumes/{row['id']}.pdf"
        row["file"] = name if name in files else None

    contents = jsonable_encoder({"exported_at": datetime.now(timezone.utc), "records": records})
    return await asyncio.to_thread(_zip, contents, files)  # off the event loop: it's CPU work
