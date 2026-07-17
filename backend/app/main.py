# Stablez — Interview System
# FastAPI Application Entry Point

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import re
import uuid
from pathlib import Path
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address)

from app.db.session import engine, SessionLocal
from app.models import interview_system as models
from app.models.interview_system import Community
from app.routers import auth, candidates, interviews, recruiters, agents, jobs, storage, onboarding_chat, communities, messages
from app.core.exceptions import StablezException, handle_stablez_exception

DEFAULT_COMMUNITIES = [
    {
        "name": "Frontend Engineers",
        "description": "A community for frontend developers, UI engineers, and React/Vue specialists.",
        "skill_tags": ["frontend", "react", "vue", "typescript", "css"],
    },
    {
        "name": "Backend Engineers",
        "description": "A community for backend developers working on APIs, databases, and server-side systems.",
        "skill_tags": ["backend", "python", "nodejs", "go", "postgresql"],
    },
    {
        "name": "Machine Learning Engineers",
        "description": "A community for ML practitioners, data scientists, and AI engineers.",
        "skill_tags": ["machine learning", "ml", "data science", "tensorflow", "pytorch"],
    },
    {
        "name": "DevOps & Cloud",
        "description": "A community for DevOps engineers, cloud infrastructure, and deployment automation.",
        "skill_tags": ["devops", "gcp", "aws", "kubernetes", "ci/cd"],
    },
]


def _generate_slug(name: str) -> str:
    slug = re.sub(r"[^\w\s-]", "", name.lower())
    slug = re.sub(r"[\s]+", "-", slug)
    return slug[:200]


def _seed_default_communities():
    db = SessionLocal()
    try:
        for community_def in DEFAULT_COMMUNITIES:
            existing = db.query(Community).filter(Community.name == community_def["name"]).first()
            if existing:
                continue
            slug = _generate_slug(community_def["name"])
            if db.query(Community).filter(Community.slug == slug).first():
                slug = f"{slug}-{uuid.uuid4().hex[:6]}"
            community = Community(
                name=community_def["name"],
                slug=slug,
                description=community_def["description"],
                skill_tags=community_def["skill_tags"],
                member_count=0,
            )
            db.add(community)
        db.commit()
    except Exception as exc:
        print(f"Failed to seed default communities: {exc}")
        db.rollback()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    print("Stablez starting...")
    # Create tables
    models.Base.metadata.create_all(bind=engine)
    _seed_default_communities()
    yield
    # Shutdown
    print("Shutting down...")


app = FastAPI(
    title="Stablez",
    description="AI-driven hiring platform for laid-off professionals",
    version="0.1.0",
    lifespan=lifespan,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_exception_handler(StablezException, lambda request, exc: JSONResponse(
    status_code=exc.status_code,
    content={"error": exc.message, "details": exc.details}
))

# CORS — adjust origins in production
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:5173"],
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
app.include_router(communities.router, prefix="/api/communities", tags=["communities"])
app.include_router(messages.router, prefix="/api/messages", tags=["messages"])


@app.get("/health")
async def health_check():
    return {"status": "ok", "service": "stablez"}

# Mount static files for local uploads (demo)
LOCAL_STORAGE_DIR = Path(__file__).parent.parent / "uploads"
LOCAL_STORAGE_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(LOCAL_STORAGE_DIR)), name="uploads")
