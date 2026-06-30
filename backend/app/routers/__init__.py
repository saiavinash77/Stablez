from fastapi import APIRouter
from app.routers import auth, candidates, interviews, recruiters, agents, jobs, storage, onboarding_chat

__all__ = ["auth", "candidates", "interviews", "recruiters", "agents", "jobs", "storage", "onboarding_chat"]
