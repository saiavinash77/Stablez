"""
Authentication router.
Simple JWT-based auth for MVP. Can be swapped for Insforge Auth later.
"""

from datetime import datetime, timedelta
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import jwt, JWTError
from passlib.context import CryptContext

from app.db.session import get_db
from app.core.config import settings
from app.models.interview_system import User

router = APIRouter()
security = HTTPBearer()
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")


def create_access_token(user_id: str, email: str, role: str) -> str:
    to_encode = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "exp": datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    }
    return jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = db.query(User).filter(User.id == user_id).first()
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


def require_role(role: str):
    def _require_role(user=Depends(get_current_user)):
        if user.role.value != role and user.role.value != "admin":
            raise HTTPException(status_code=403, detail=f"Required role: {role}")
        return user
    return _require_role


# ---------- Public Endpoints ----------

@router.post("/register")
def register(
    email: str,
    password: str,
    name: str,
    role: str,  # "candidate" or "recruiter"
    db: Session = Depends(get_db)
):
    # Check if user exists
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Create user
    from app.models.interview_system import UserRole
    user_role = UserRole.candidate if role == "candidate" else UserRole.recruiter
    
    user = User(
        email=email,
        name=name,
        role=user_role,
        password_hash=pwd_context.hash(password),
        email_verified=False,
    )
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    token = create_access_token(str(user.id), user.email, user.role.value)
    return {"access_token": token, "token_type": "bearer", "user_id": str(user.id), "role": user.role.value}


@router.post("/login")
def login(
    email: str,
    password: str,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.email == email).first()
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not user.password_hash or not pwd_context.verify(password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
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
