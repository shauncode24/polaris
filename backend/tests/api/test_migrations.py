"""The migrations can be undone all the way and applied again. Run on a database
of its own, so the data other tests share isn't touched.
"""
import asyncio

from alembic import command
from alembic.config import Config
from sqlalchemy import make_url, text

from app.core.settings import settings
from tests.api.conftest import BACKEND_DIR, _new_engine

NAME = "polaris_migrations_test"


async def _on_server(*statements: str) -> None:
    engine = _new_engine()
    async with engine.connect() as connection:
        connection = await connection.execution_options(isolation_level="AUTOCOMMIT")
        for statement in statements:
            await connection.execute(text(statement))
    await engine.dispose()


def test_the_migrations_go_down_to_nothing_and_back(monkeypatch):
    drop = f"DROP DATABASE IF EXISTS {NAME} WITH (FORCE)"
    asyncio.run(_on_server(drop, f"CREATE DATABASE {NAME}"))
    config = Config(str(BACKEND_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(BACKEND_DIR / "migrations"))
    url = make_url(settings.database_url).set(database=NAME).render_as_string(hide_password=False)
    try:
        with monkeypatch.context() as patch:
            patch.setattr(settings, "database_url", url)
            command.upgrade(config, "head")
            command.downgrade(config, "base")
            command.upgrade(config, "head")
    finally:
        asyncio.run(_on_server(drop))
