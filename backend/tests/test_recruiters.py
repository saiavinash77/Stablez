"""
Tests for recruiter endpoints — search, shortlist, campaigns, analytics.
"""
import pytest
from fastapi.testclient import TestClient


def _register_candidate(client, email: str, name: str):
    """Helper to register a candidate and return token + user_id."""
    res = client.post("/api/auth/register", json={
        "email": email,
        "password": "password123",
        "name": name,
        "role": "candidate",
    })
    assert res.status_code == 200
    return res.json()


def _register_recruiter(client, email: str = "recruiter@test.com"):
    """Helper to register a recruiter and return token."""
    res = client.post("/api/auth/register", json={
        "email": email,
        "password": "password123",
        "name": "Test Recruiter",
        "role": "recruiter",
    })
    assert res.status_code == 200
    return res.json()


def _auth_header(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


class TestRecruiterEndpoints:

    def test_create_recruiter_profile(self, client: TestClient):
        """Recruiter should be able to create their profile."""
        recruiter = _register_recruiter(client)
        token = recruiter["access_token"]

        response = client.post(
            "/api/recruiters/onboarding",
            params={"company_name": "Tech Corp", "job_title": "Hiring Manager"},
            headers=_auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["company_name"] == "Tech Corp"
        assert data["job_title"] == "Hiring Manager"

    def test_create_duplicate_profile_fails(self, client: TestClient):
        """Creating a second profile should fail."""
        recruiter = _register_recruiter(client)
        token = recruiter["access_token"]

        client.post(
            "/api/recruiters/onboarding",
            params={"company_name": "Tech Corp"},
            headers=_auth_header(token),
        )
        response = client.post(
            "/api/recruiters/onboarding",
            params={"company_name": "Another Corp"},
            headers=_auth_header(token),
        )
        assert response.status_code == 400

    def test_search_candidates_requires_recruiter(self, client: TestClient):
        """Candidate role should not be able to search."""
        cand = _register_candidate(client, "cand@test.com", "Test Candidate")
        token = cand["access_token"]

        response = client.get(
            "/api/recruiters/candidates",
            headers=_auth_header(token),
        )
        assert response.status_code in (403, 401)

    def test_search_candidates_empty(self, client: TestClient):
        """Search with no candidates should return empty list."""
        recruiter = _register_recruiter(client)
        token = recruiter["access_token"]

        # Create recruiter profile
        client.post(
            "/api/recruiters/onboarding",
            params={"company_name": "Tech Corp"},
            headers=_auth_header(token),
        )

        response = client.get(
            "/api/recruiters/candidates",
            headers=_auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 0
        assert data["items"] == []

    def test_shortlist_flow(self, client: TestClient):
        """Full shortlist workflow: add → list → update."""
        # Register candidate
        cand = _register_candidate(client, "cand@test.com", "Jane Doe")
        cand_id = cand["user_id"]

        # Register recruiter
        recruiter = _register_recruiter(client)
        r_token = recruiter["access_token"]

        client.post(
            "/api/recruiters/onboarding",
            params={"company_name": "Tech Corp"},
            headers=_auth_header(r_token),
        )

        # Add to shortlist
        response = client.post(
            "/api/recruiters/shortlist",
            json={"candidate_id": cand_id, "notes": "Great profile"},
            headers=_auth_header(r_token),
        )
        assert response.status_code == 200

        # List shortlist
        response = client.get(
            "/api/recruiters/shortlist",
            headers=_auth_header(r_token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["total"] >= 1

    def test_campaign_crud(self, client: TestClient):
        """Create and list job campaigns."""
        recruiter = _register_recruiter(client)
        token = recruiter["access_token"]

        client.post(
            "/api/recruiters/onboarding",
            params={"company_name": "Tech Corp"},
            headers=_auth_header(token),
        )

        # Create campaign
        response = client.post(
            "/api/recruiters/campaigns",
            json={
                "title": "Senior React Devs",
                "agent_domain": "frontend",
                "agent_persona": "senior-frontend-engineer",
                "focus_skills": ["react", "typescript", "graphql"],
            },
            headers=_auth_header(token),
        )
        assert response.status_code == 200
        campaign = response.json()
        assert campaign["title"] == "Senior React Devs"

        # List campaigns
        response = client.get(
            "/api/recruiters/campaigns",
            headers=_auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert data["total"] >= 1

    def test_analytics_endpoint(self, client: TestClient):
        """Analytics should return counts without crashing."""
        recruiter = _register_recruiter(client)
        token = recruiter["access_token"]

        client.post(
            "/api/recruiters/onboarding",
            params={"company_name": "Tech Corp"},
            headers=_auth_header(token),
        )

        response = client.get(
            "/api/recruiters/analytics",
            headers=_auth_header(token),
        )
        assert response.status_code == 200
        data = response.json()
        assert "candidates_viewed" in data
        assert "shortlists_created" in data
        assert "interviews_sent" in data