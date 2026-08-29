import asyncio

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import create_async_engine

import app.db as db_module
from app.db import Base
from app import models  # noqa: F401 — registers models on Base.metadata

TEST_DATABASE_URL = "sqlite+aiosqlite:///:memory:"


@pytest_asyncio.fixture
async def app_instance(monkeypatch):
    from sqlalchemy.ext.asyncio import async_sessionmaker
    from sqlalchemy.pool import StaticPool

    test_engine = create_async_engine(TEST_DATABASE_URL, poolclass=StaticPool)
    test_session = async_sessionmaker(test_engine, expire_on_commit=False)

    monkeypatch.setattr(db_module, "engine", test_engine)
    monkeypatch.setattr(db_module, "async_session", test_session)

    async with test_engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    # Import after patching so routers/services resolve the patched session factory.
    from app.main import app as fastapi_app
    from app.services.manager import data_source_manager

    monkeypatch.setattr(data_source_manager, "start_all", lambda: asyncio.sleep(0))

    import app.services.ingest as ingest_module

    monkeypatch.setattr(ingest_module, "async_session", test_session)

    yield fastapi_app

    await test_engine.dispose()


@pytest_asyncio.fixture
async def client(app_instance):
    from app.services.manager import data_source_manager

    transport = ASGITransport(app=app_instance)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
    await data_source_manager.stop_all()
