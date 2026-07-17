"""
Tests for authentication endpoints (register, login, me).
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session


class TestAuth:
    """Test authentication flow."""

    def test_register_candidate(self, client: TestClient, sample_user_data: dict):
        """A new user should be able to register as a candidate."""
        response = client.post("/api/auth/register", json=sample_user_data)
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["role"] == "candidate"
        assert "user_id" in data

    def test_register_recruiter(self, client: TestClient, sample_recruiter_data: dict):
        """A new user should be able to register as a recruiter."""
        response = client.post("/api/auth/register", json=sample_recruiter_data)
        assert response.status_code == 200
        data = response.json()
        assert data["role"] == "recruiter"

    def test_register_duplicate_email(self, client: TestClient, sample_user_data: dict):
        """Registering with an existing email should fail."""
        client.post("/api/auth/register", json=sample_user_data)
        response = client.post("/api/auth/register", json=sample_user_data)
        assert response.status_code == 409
        assert "already" in response.text.lower()

    def test_login_success(self, client: TestClient, sample_user_data: dict):
        """Registered user should be able to log in."""
        reg = client.post("/api/auth/register", json=sample_user_data).json()
        response = client.post("/api/auth/login", json={
            "email": sample_user_data["email"],
            "password": sample_user_data["password"],
        })
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data

    def test_login_wrong_password(self, client: TestClient, sample_user_data: dict):
        """Login with wrong password should fail."""
        client.post("/api/auth/register", json=sample_user_data)
        response = client.post("/api/auth/login", json={
            "email": sample_user_data["email"],
            "password": "wrongpassword",
        })
        assert response.status_code == 401

    def test_me_endpoint(self, client: TestClient, sample_user_data: dict):
        """GET /me should return the authenticated user's data."""
        reg = client.post("/api/auth/register", json=sample_user_data).json()
        token = reg["access_token"]
        response = client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {token}"}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == sample_user_data["email"]
        assert data["name"] == sample_user_data["name"]

    def test_me_unauthenticated(self, client: TestClient):
        """GET /me without token should return 401 or 403 (both okay as security response)."""
        response = client.get("/api/auth/me")
        assert response.status_code in (401, 403)