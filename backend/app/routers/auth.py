"""
Authentication router.
Simple JWT-based auth for MVP. Can be swapped for another external auth provider later.
"""

from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.orm import Session
from jose import jwt
from passlib.context import CryptContext
from pydantic import BaseModel
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.db.session import get_db
from app.core.config import settings
from app.models.interview_system import User
from app.core.deps import get_current_user
from app.core.exceptions import ConflictException, UnauthorizedException, BadRequestException

limiter = Limiter(key_func=get_remote_address)

router = APIRouter()
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


class RegisterRequest(BaseModel):
    email: str
    password: str
    name: str
    role: str

class LoginRequest(BaseModel):
    email: str
    password: str


def create_access_token(user_id: str, email: str, role: str) -> str:
    to_encode = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "exp": datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


# ---------- Public Endpoints ----------

@router.post("/register")
@limiter.limit("5/minute")  # Limit to 5 registrations per minute per IP
def register(
    request: Request,
    payload: RegisterRequest,
    db: Session = Depends(get_db)
):
    # Check if user exists
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise ConflictException("Email already registered")
    
    # Create user
    from app.models.interview_system import UserRole
    user_role = UserRole.candidate if payload.role == "candidate" else UserRole.recruiter
    
    user = User(
        email=payload.email,
        name=payload.name,
        role=user_role,
        password_hash=pwd_context.hash(payload.password),
        email_verified=False,
    )
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    token = create_access_token(str(user.id), user.email, user.role.value)
    return {"access_token": token, "token_type": "bearer", "user_id": str(user.id), "role": user.role.value}


@router.post("/login")
@limiter.limit("10/minute")  # Limit to 10 login attempts per minute per IP
def login(
    request: Request,
    payload: LoginRequest,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == payload.email).first()
    if not user:
        raise UnauthorizedException("Invalid credentials")
    
    if not user.password_hash or not pwd_context.verify(payload.password, user.password_hash):
        raise UnauthorizedException("Invalid credentials")
    
    token = create_access_token(str(user.id), user.email, user.role.value)
    return {"access_token": token, "token_type": "bearer", "user_id": str(user.id), "role": user.role.value}


@router.get("/me")
def get_me(current_user=Depends(get_current_user)):
    return {
        "id": str(current_user.id),
        "email": current_user.email,
        "name": current_user.name,
        "role": current_user.role.value,
        "email_verified": current_user.email_verified,
    }
