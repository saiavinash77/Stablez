# Insforge Integration Guide â€” Layoff Rescue Platform

> **One platform. Auth + Database + Storage + AI. No scattered services.**

## What Insforge Provides

| Service | What We Use It For | Replaces |
|---------|-------------------|----------|
| **Auth** | Candidate/Recruiter login, JWT tokens, role management | Auth0, Supabase Auth, Cognito |
| **Database** | PostgreSQL (same instance, new schema/tables) | Neon, Supabase Postgres, RDS |
| **Storage** | Resume uploads, layoff proof documents | AWS S3, Supabase Storage |
| **AI Gateway** | NVIDIA NIM-compatible model calls with rate limiting and cost tracking | Direct NVIDIA NIM calls |
| **Edge Functions** | Serverless API endpoints (optional, can use FastAPI instead) | Vercel Functions, AWS Lambda |
| **Deployment** | Frontend hosting + backend deployment | Vercel + Railway separately |

## How We Connect

### 1. Database (Insforge PostgreSQL)
- Your existing FastAPI app already connects to PostgreSQL via SQLAlchemy.
- **No change needed** to the connection layer. Just use the same `DATABASE_URL` that Insforge provides.
- New tables for the Interview System will be added to the same database.

```python
# Your existing .env
DATABASE_URL=postgresql://user:pass@insforge-db-host:5432/yourdb
```

### 2. Auth (Insforge Auth)
- Insforge provides JWT-based auth with role claims.
- Your existing FastAPI `get_current_user` dependency works with Insforge JWT tokens.
- Update `get_current_user` to validate Insforge JWT instead of Cognito/Auth0.

```python
# app/core/deps.py (update your existing file)
from jose import jwt, JWTError
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

INSFORGE_JWKS_URL = "https://auth.insforge.dev/.well-known/jwks.json"
security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, jwks_key, algorithms=["RS256"], audience="your-app-id")
        user_id = payload.get("sub")
        roles = payload.get("roles", [])
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"id": user_id, "email": payload.get("email"), "roles": roles}
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
```

### 3. Storage (Insforge Storage)
- Upload resumes and layoff proof to Insforge Storage buckets.
- Generate presigned URLs for download (same as S3, but simpler API).

```python
import requests

def get_presigned_upload_url(filename: str, file_type: str) -> dict:
    resp = requests.post(
        "https://api.insforge.dev/v1/storage/presigned-url",
        headers={"Authorization": f"Bearer {INSFORGE_API_KEY}"},
        json={"bucket": "layoff-rescue", "filename": filename, "contentType": file_type}
    )
    return resp.json()  # { uploadUrl, fileUrl }
```

### 4. AI Gateway (Insforge AI)
- Call NVIDIA NIM through Insforge's gateway if your Insforge project is configured for it.
- Benefits: unified billing, rate limiting, request logging, cost tracking.
- No need to manage your own NVIDIA NIM API Key.

```python
import requests

def generate_interview_question(candidate_profile: dict) -> dict:
    resp = requests.post(
        "https://api.insforge.dev/v1/ai/chat/completions",
        headers={"Authorization": f"Bearer {INSFORGE_API_KEY}", "Content-Type": "application/json"},
        json={
            "model": "meta/llama-3.1-8b-instruct",
            "messages": [
                {"role": "system", "content": "You are a technical interviewer..."},
                {"role": "user", "content": f"Candidate profile: {candidate_profile}"}
            ],
            "temperature": 0.7,
            "response_format": {"type": "json_object"}
        }
    )
    return resp.json()
```

## What You Need From Insforge

1. **Project API Key** â€” for backend API calls (store in `.env`, never expose to frontend)
2. **Database Connection String** â€” for SQLAlchemy (same as current PostgreSQL URL)
3. **Auth App ID / Client ID** â€” for JWT validation
4. **Storage Bucket Name** â€” for file uploads
5. **AI Model Access** â€” NVIDIA NIM model access enabled on your project

## Environment Variables (`.env`)

```env
# Insforge
INSFORGE_API_KEY=sk_live_xxxxxxxx
INSFORGE_PROJECT_ID=proj_xxxxxxxx
INSFORGE_AUTH_URL=https://auth.insforge.dev
INSFORGE_STORAGE_URL=https://storage.insforge.dev
INSFORGE_AI_URL=https://api.insforge.dev/v1/ai

# Database (provided by Insforge)
DATABASE_URL=postgresql://user:pass@db.insforge.dev:5432/yourdb

# Frontend
NEXT_PUBLIC_AUTH_URL=https://auth.insforge.dev
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_INSFORGE_PROJECT_ID=proj_xxxxxxxx
```

## What We Keep From Existing Code

- FastAPI backend structure (models, routers, schemas, deps)
- Next.js frontend structure (app router, shadcn/ui, Tailwind)
- SQLAlchemy ORM (works with any PostgreSQL)
- JWT auth pattern (just change the JWKS URL)

## What We Add New

- Interview System models, routers, schemas
- AI Interview Service (calls NVIDIA NIM directly, or through Insforge AI Gateway when configured)
- Candidate onboarding pages
- Recruiter dashboard pages
- Scorecard display
- Monaco Editor for coding interviews

## Next Steps

1. Get your Insforge API key and project credentials
2. Update `DATABASE_URL` in your `.env` to use Insforge PostgreSQL (or keep existing if it already is)
3. Update `get_current_user` dependency to validate Insforge JWT
4. Start building the Interview System models and routers
5. Connect to NVIDIA NIM directly, or route NIM-compatible calls through Insforge AI Gateway

---

> **The key insight:** Your existing FastAPI + Next.js + PostgreSQL stack is already compatible with Insforge. You don't need to rewrite anything. Just add the new Interview System tables and update the AI calls to go through Insforge's gateway.

