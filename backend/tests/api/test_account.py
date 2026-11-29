"""Downloading everything held about a user, and deleting the account. Real
database.
"""
import asyncio
import io
import json
import threading
import uuid
import zipfile
from datetime import date

import pytest
from sqlalchemy import LargeBinary, func, insert, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.api import account as account_api
from app.core import rate_limit
from app.core.database import Base
from app.core.security import encrypt_secret
from app.models.facts import Certificate, User
from app.services.account.data import (
    FILE_COLUMN,
    FILE_TABLE,
    NOT_EXPORTED,
    OWNED_THROUGH,
    SECRET_COLUMNS,
    SHARED,
    delete_account,
    user_tables,
)
from app.services.auth import email_links
from tests.api.account_seed import PDF, row_counts, seed_every_table
from tests.api.conftest import _new_engine
from tests.api.test_evidence import auth, run
from tests.api.test_job_library import new_user
from tests.api.test_password_auth import PASSWORD
from tests.api.test_sessions import Browser
from tests.llm_stub import model  # noqa: F401 (a fixture)

TABLES = Base.metadata.tables


@pytest.fixture(autouse=True)
def fresh_limits():
    rate_limit.sign_ins.clear()
    yield
    rate_limit.sign_ins.clear()


def marker() -> str:
    return "z" + uuid.uuid4().hex[:7]


def seed(mark=None):
    return run(lambda db: seed_every_table(db, mark or marker()))


def counts(user_id) -> dict:
    return run(lambda db: row_counts(db, user_id))


def total(table_name) -> int:
    async def go(db):
        return await db.scalar(select(func.count()).select_from(TABLES[table_name]))
    return run(go)


def delete_request(client, headers, **body):
    return client.request("DELETE", "/account", headers=headers, json=body)


@pytest.fixture
def member(client, seeded):
    """A signed-in browser with an account that has a password."""
    browser = Browser(client)
    browser.register()
    return browser


def headers(browser) -> dict:
    return {"Authorization": f"Bearer {browser.access}"}


def user_id_of(browser) -> uuid.UUID:
    async def go(db):
        return await db.scalar(select(User.id).where(User.email == browser.email))
    return run(go)


# --- every table is accounted for -------------------------------------------

def test_every_table_is_either_shared_or_belongs_to_users():
    for name, table in TABLES.items():
        ways = [name in SHARED, name == "users", "user_id" in table.c, name in OWNED_THROUGH]
        assert sum(ways) == 1, (
            f"{name}: give it a user_id, or list it in OWNED_THROUGH (or in SHARED, if nothing in it "
            "says whose it is) in services/account/data.py"
        )


def test_a_shared_table_cannot_say_whose_a_row_is():
    for name in SHARED:
        targets = {fk.column.table.name for column in TABLES[name].columns for fk in column.foreign_keys}
        assert not targets - SHARED, name


def test_rows_reached_through_another_table_point_at_one_that_has_an_owner():
    for name, (column, parent) in OWNED_THROUGH.items():
        assert {fk.column.table.name for fk in TABLES[name].c[column].foreign_keys} == {parent}
        assert "user_id" in TABLES[parent].c


def test_every_user_id_is_required():
    assert [n for n, t in TABLES.items() if "user_id" in t.c and t.c.user_id.nullable] == []


def test_the_database_has_no_table_the_models_leave_out(client, seeded):
    async def go(db):
        result = await db.execute(text(
            "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"))
        return set(result.scalars())
    assert run(go) - {"alembic_version"} == set(TABLES)


def test_uploaded_files_are_all_in_the_one_place_the_copy_reads():
    stored = [(t.name, c.name) for t in TABLES.values() for c in t.columns if isinstance(c.type, LargeBinary)]
    assert stored == [(FILE_TABLE, FILE_COLUMN)]


# --- deleting ----------------------------------------------------------------

def test_deleting_removes_every_row_of_that_user_and_no_one_elses(client, seeded):
    leaving, staying = seed(), seed()
    assert all(counts(leaving).values()), "the check below means nothing for an empty table"
    before = counts(staying)
    totals = {table.name: total(table.name) for table in user_tables()}
    shared = {name: total(name) for name in SHARED}

    run(lambda db: delete_account(db, leaving))

    assert counts(staying) == before
    gone = {name: totals[name] - total(name) for name in totals}
    assert gone == before  # exactly the same rows as the other user was given
    assert not any(counts(leaving).values())
    assert {name: total(name) for name in SHARED} == shared


def test_the_password_confirms_it(client, member):
    user_id = user_id_of(member)

    for body in [{}, {"password": "wrong-password"}, {"email": member.email}]:
        response = delete_request(client, headers(member), **body)
        assert (response.status_code, response.json()) == (403, {"detail": account_api.WRONG_PASSWORD})
    assert counts(user_id)["users"] == 1

    assert delete_request(client, headers(member), password=PASSWORD).status_code == 204
    assert not any(counts(user_id).values())


def test_an_account_without_a_password_is_confirmed_by_its_address(client, seeded):
    user = new_user()
    email = f"{uuid.uuid4().hex}@Example.com"

    async def set_email(db):
        await db.execute(User.__table__.update().where(User.id == user.id).values(email=email))
        await db.commit()
    run(set_email)

    for body in [{}, {"email": "someone@else.test"}, {"password": PASSWORD}]:
        response = delete_request(client, auth(user.id), **body)
        assert (response.status_code, response.json()) == (403, {"detail": account_api.WRONG_EMAIL})

    assert delete_request(client, auth(user.id), email=f"  {email.lower()} ").status_code == 204
    assert counts(user.id)["users"] == 0


def test_only_the_signed_in_user_is_deleted(client, member):
    other = Browser(client)
    other.register()

    assert delete_request(client, headers(member), password=PASSWORD).status_code == 204

    assert other.me().status_code == 200 and other.refresh().status_code == 200


def test_nothing_of_the_sign_in_works_afterwards(client, member):
    email = member.email
    reset = email_links.reset_token(run(lambda db: db.scalar(select(User).where(User.email == email))))
    delete_request(client, headers(member), password=PASSWORD)

    assert member.me().status_code == 401
    assert member.refresh().status_code == 401
    assert member.sign_in(email).status_code == 401
    client.cookies.clear()
    assert client.post("/auth/password/reset", json={"token": reset, "password": "new-password-1"}).status_code == 400
    again = client.post("/auth/register", json={"first_name": "Noor", "email": email, "password": PASSWORD})
    assert again.status_code == 200  # the address is free
    client.cookies.clear()


def test_deleting_needs_a_sign_in(client, seeded):
    assert client.request("DELETE", "/account", json={"password": PASSWORD}).status_code == 401
    assert client.get("/account/export").status_code == 401


def test_the_password_cannot_be_guessed_here_without_limit(client, member, monkeypatch):
    monkeypatch.setattr(rate_limit.sign_ins, "limit", 3)
    rate_limit.sign_ins.clear()
    for _ in range(3):
        assert delete_request(client, headers(member), password="guess-guess").status_code == 403

    refused = delete_request(client, headers(member), password=PASSWORD)

    assert refused.status_code == 429 and int(refused.headers["retry-after"]) >= 1
    assert refused.json()["detail"].startswith("Too many attempts.")
    assert counts(user_id_of(member))["users"] == 1


def test_work_running_for_the_user_is_stopped(client, member, monkeypatch, model):
    stopped, reached = threading.Event(), threading.Event()

    async def slow(*args, **kwargs):
        reached.set()
        try:
            await asyncio.sleep(60)
        except asyncio.CancelledError:
            stopped.set()
            raise
    monkeypatch.setattr("app.api.github.generate_github_portfolio_review", slow)
    other_release = threading.Event()

    async def theirs(*args, **kwargs):
        while not other_release.is_set():
            await asyncio.sleep(0.01)
        return {"headline": "done"}

    assert client.start("POST", "/github/review", headers=headers(member)).status_code == 202
    assert reached.wait(10)
    monkeypatch.setattr("app.api.github.generate_github_portfolio_review", theirs)
    other = new_user()
    started = client.start("POST", "/github/review", headers=auth(other.id))
    try:
        assert delete_request(client, headers(member), password=PASSWORD).status_code == 204
        assert stopped.is_set()
    finally:
        other_release.set()
    # Someone else's job carries on.
    for _ in range(200):
        job = client.get(f"/background-jobs/{started.json()['job_id']}", headers=auth(other.id)).json()
        if job["status"] != "running":
            break
        stopped.wait(0.02)
    assert job["status"] == "succeeded"


def own_engine():
    engine = _new_engine()
    return engine, async_sessionmaker(engine, expire_on_commit=False, class_=AsyncSession)


def certificate(user_id):
    return insert(Certificate.__table__).values(id=uuid.uuid4(), user_id=user_id, name="late", issuer="x", date=date(2026, 1, 1))


def test_a_row_being_saved_meanwhile_is_deleted_too(client, seeded):
    user_id = seed()

    async def go():
        engine, factory = own_engine()
        try:
            async with factory() as writing, factory() as deleting:
                await writing.execute(certificate(user_id))  # not committed yet
                deletion = asyncio.create_task(delete_account(deleting, user_id))
                await asyncio.sleep(0.5)
                waited = not deletion.done()
                await writing.commit()
                await asyncio.wait_for(deletion, 10)
                return waited
        finally:
            await engine.dispose()

    assert asyncio.run(go()) is True
    assert not any(counts(user_id).values())


def test_a_row_saved_while_deleting_waits_and_then_fails(client, seeded):
    user_id = seed()

    async def go():
        engine, factory = own_engine()
        try:
            async with factory() as deleting, factory() as writing:
                hold, held = asyncio.Event(), asyncio.Event()
                commit = deleting.commit

                async def commit_when_told():
                    held.set()
                    await hold.wait()
                    await commit()
                deleting.commit = commit_when_told

                deletion = asyncio.create_task(delete_account(deleting, user_id))
                await asyncio.wait_for(held.wait(), 10)  # everything deleted, not committed

                async def write():
                    await writing.execute(certificate(user_id))
                    await writing.commit()
                saving = asyncio.create_task(write())
                await asyncio.sleep(0.5)
                waited = not saving.done()
                hold.set()
                await asyncio.wait_for(deletion, 10)
                with pytest.raises(IntegrityError):
                    await asyncio.wait_for(saving, 10)
                return waited
        finally:
            await engine.dispose()

    assert asyncio.run(go()) is True
    assert not any(counts(user_id).values())


# --- a copy of the data ------------------------------------------------------

def download(client, user_id):
    response = client.get("/account/export", headers=auth(user_id))
    assert response.status_code == 200, response.text[:300]
    return response, zipfile.ZipFile(io.BytesIO(response.content))


def test_the_copy_holds_the_users_records_and_files(client, seeded):
    mark = marker()
    user_id = seed(mark)

    response, archive = download(client, user_id)

    assert response.headers["content-type"] == "application/zip"
    assert response.headers["content-disposition"].startswith('attachment; filename="polaris-data-')
    assert response.headers["cache-control"] == "no-store"
    records = json.loads(archive.read("data.json"))["records"]
    expected = {table.name for table in user_tables()} - NOT_EXPORTED
    assert set(records) == expected
    assert all(records.values()), [name for name, rows in records.items() if not rows]
    assert records["users"][0]["id"] == str(user_id)
    assert records["skill_evidence"][0]["skill"] == f"{mark}-skill"
    assert records["project_capabilities"][0]["capability"] == f"{mark}-ability"
    [resume] = records["resumes"]
    assert archive.read(resume["file"]) == PDF
    assert archive.namelist() == ["data.json", resume["file"]]


def test_the_copy_holds_no_secret(client, seeded):
    user_id = seed()
    secrets = {"password_hash": "$2b$12$a-password-hash", "github_token": encrypt_secret("ghp_secret-token")}

    async def set_secrets(db):
        await db.execute(User.__table__.update().where(User.id == user_id).values(**secrets))
        await db.commit()
    run(set_secrets)

    _, archive = download(client, user_id)

    written = archive.read("data.json").decode()
    assert not any(value in written for value in secrets.values())
    assert "ghp_secret-token" not in written
    assert not SECRET_COLUMNS & set(json.loads(written)["records"]["users"][0])


def test_the_copy_holds_nothing_of_anyone_elses(client, seeded):
    mine, theirs = marker(), marker()
    user_id = seed(mine)
    seed(theirs)

    _, archive = download(client, user_id)

    written = archive.read("data.json").decode()
    assert mine in written and theirs not in written
    assert len(archive.namelist()) == 2


def test_a_new_account_gets_a_copy_with_nothing_but_itself(client, member):
    _, archive = download(client, user_id_of(member))
    records = json.loads(archive.read("data.json"))["records"]
    assert [name for name, rows in records.items() if rows] == ["users"]
    assert records["users"][0]["email"] == member.email


def test_the_app_is_told_whether_there_is_a_password(client, member):
    assert member.me().json()["has_password"] is True
    assert client.get("/auth/me", headers=auth(new_user().id)).json()["has_password"] is False
