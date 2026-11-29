"""Puts a row in every table that holds users' data, working from the columns, so
that a table added later is filled too; and counts a user's rows.
"""
import uuid
from datetime import date, datetime, timezone

from sqlalchemy import ARRAY, JSON, Boolean, Date, DateTime, Float, Integer, LargeBinary, String, Uuid
from sqlalchemy import func, insert, select

from app.core.database import Base
from app.services.account.data import SHARED, rows_of, user_tables

PDF = b"%PDF-1.4 a stand-in resume \x00\xff"


def _value(table, column, marker):
    kind = column.type
    if isinstance(kind, Boolean):
        return False
    if isinstance(kind, Integer):
        return 1
    if isinstance(kind, Float):
        return 0.5
    if isinstance(kind, DateTime):
        return datetime.now(timezone.utc)
    if isinstance(kind, Date):
        return date(2026, 1, 1)
    if isinstance(kind, LargeBinary):
        return PDF
    if isinstance(kind, Uuid):
        return uuid.uuid4()
    if isinstance(kind, JSON):
        return {"note": f"{marker} {table.name}.{column.name}"}
    if isinstance(kind, ARRAY):
        return [f"{marker} {column.name}"]
    assert isinstance(kind, String), f"no stand-in for {table.name}.{column.name} ({kind})"
    return f"{marker} {table.name}.{column.name}"[: kind.length]


async def seed_every_table(db, marker: str) -> uuid.UUID:
    """A new user with a row in every table. Each text value holds `marker`
    (keep it short: some columns are narrow). Returns the user's id.
    """
    tables = Base.metadata.tables
    shared = {"skills": uuid.uuid4(), "capabilities": uuid.uuid4()}
    await db.execute(insert(tables["skills"]).values(
        id=shared["skills"], name=f"{marker}-skill", canonical_name=f"{marker}-skill"))
    await db.execute(insert(tables["capabilities"]).values(id=shared["capabilities"], name=f"{marker}-ability"))

    ids = {}
    for table in user_tables():
        row = {}
        for column in table.columns:
            if column.foreign_keys:
                target = next(iter(column.foreign_keys)).column.table.name
                if target in SHARED:
                    row[column.name] = shared[target]
                elif target != table.name:
                    row[column.name] = ids[target]
            elif column.name == "id":
                row["id"] = uuid.uuid4()
            else:
                row[column.name] = _value(table, column, marker)
        if table.name == "users":
            row["email"] = f"{marker}-{uuid.uuid4().hex}@example.com"
        await db.execute(insert(table).values(**row))
        ids[table.name] = row.get("id")

        # Rows that point at another row of their own table.
        own = [c.name for c in table.columns for fk in c.foreign_keys if fk.column.table is table]
        if own:
            await db.execute(insert(table).values(**row | {"id": uuid.uuid4()} | {name: row["id"] for name in own}))
    await db.commit()
    return ids["users"]


async def row_counts(db, user_id) -> dict[str, int]:
    """How many rows the user has in each table. Rows reached through another
    table are only found while that table's rows are there, so the whole of
    those tables is counted by `orphans` too.
    """
    return {
        table.name: await db.scalar(select(func.count()).select_from(table).where(rows_of(table, user_id)))
        for table in user_tables()
    }
