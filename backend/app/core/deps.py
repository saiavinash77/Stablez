"""
Common dependencies for FastAPI routes.
"""

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session

from app.db.session import get_db, SessionLocal
from app.core.config import settings
from app.models.interview_system import User

security = HTTPBearer()


import uuid as _uuid
def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):
    """Validate JWT and return current user."""
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        user_id = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token: no user ID")
        
        try:
            user_uuid = _uuid.UUID(user_id)
        except ValueError:
            raise HTTPException(status_code=401, detail="Invalid token: invalid user ID")
        
        user = db.query(User).filter(User.id == user_uuid).first()
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")


def require_role(role: str):
    """Factory that returns a dependency requiring a specific role."""
    def _check_role(user: User = Depends(get_current_user)):
        if user.role.value != role and user.role.value != "admin":
            raise HTTPException(
                status_code=403, 
                detail=f"Access denied. Required role: {role}"
            )
        return user
    return _check_role
