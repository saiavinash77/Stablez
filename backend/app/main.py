# Layoff Rescue Platform — Interview System
# FastAPI Application Entry Point

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from app.db.session import engine
from app.models import interview_system as models
from app.routers import auth, candidates, interviews, recruiters, agents, jobs, storage, onboarding_chat


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Layoff Rescue Platform starting...")
    yield
    # Shutdown
    print("Shutting down...")


app = FastAPI(
    title="Layoff Rescue Platform",
    description="AI-driven hiring platform for laid-off professionals",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS — adjust origins in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(candidates.router, prefix="/api/candidates", tags=["candidates"])
app.include_router(interviews.router, prefix="/api/interviews", tags=["interviews"])
app.include_router(recruiters.router, prefix="/api/recruiters", tags=["recruiters"])
app.include_router(agents.router, prefix="/api/agents", tags=["agents"])
app.include_router(jobs.router, prefix="/api/jobs", tags=["jobs"])
app.include_router(storage.router, prefix="/api/storage", tags=["storage"])
app.include_router(onboarding_chat.router, prefix="/api/onboarding", tags=["onboarding"])


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "layoff-rescue"}
