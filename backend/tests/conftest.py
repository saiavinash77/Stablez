"""
Shared fixtures for backend tests.
Uses SQLite with custom type adapters for PostgreSQL compatibility.
"""
import sys
import uuid as _uuid
from pathlib import Path
from typing import Generator

# Ensure backend root is in path BEFORE any app imports
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# Patch: Register UUID adapter for sqlite3 BEFORE any model imports
import sqlite3

# Register UUID adapter for sqlite3 - store as hex string
sqlite3.register_adapter(_uuid.UUID, lambda u: u.hex)
sqlite3.register_converter("UUID", lambda b: _uuid.UUID(b.decode()) if isinstance(b, bytes) else _uuid.UUID(b))

# Patch SQLAlchemy UUID for SQLite - handle both DDL and runtime
from sqlalchemy.dialects.postgresql import UUID, JSONB, ARRAY
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.types import TypeDecorator, String, Text

@compiles(UUID, "sqlite")
def _compile_uuid_sqlite(element, compiler, **kw):
    return "VARCHAR(36)"

@compiles(JSONB, "sqlite")
def _compile_jsonb_sqlite(element, compiler, **kw):
    return "TEXT"

@compiles(ARRAY, "sqlite")
def _compile_array_sqlite(element, compiler, **kw):
    return "TEXT"


# Patch slowapi completely before importing app modules
from unittest.mock import patch
patch('slowapi.Limiter.limit', lambda *args, **kwargs: lambda func: func).start()

# Now safe to import app modules
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.db.session import Base, get_db
from app.main import app


TEST_DATABASE_URL = "sqlite:///./test.db"
engine = create_engine(
    TEST_DATABASE_URL,
    connect_args={"check_same_thread": False},
)

TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="function")
def db_session() -> Generator[Session, None, None]:
    """Create a fresh database for each test function."""
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db_session: Session) -> Generator[TestClient, None, None]:
    """Create a FastAPI TestClient that uses the test database."""
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    # Override dependencies
    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def sample_user_data() -> dict:
    return {
        "email": "test@example.com",
        "password": "securepassword123",
        "name": "Test User",
        "role": "candidate",
    }


@pytest.fixture(scope="function")
def sample_recruiter_data() -> dict:
    return {
        "email": "recruiter@example.com",
        "password": "securepassword123",
        "name": "Test Recruiter",
        "role": "recruiter",
    }