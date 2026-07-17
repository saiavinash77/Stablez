"""
In-app Messaging Router.
Allows candidates and recruiters to send and receive direct messages.
"""
import uuid
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.db.session import get_db
from app.core.deps import get_current_user
from app.models.interview_system import User, Message

router = APIRouter()


@router.post("")
def send_message(
    receiver_id: uuid.UUID,
    content: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Send a direct message to another user."""
    if current_user.id == receiver_id:
        raise HTTPException(status_code=400, detail="Cannot send message to yourself")
    
    receiver = db.query(User).filter(User.id == receiver_id).first()
    if not receiver:
        raise HTTPException(status_code=404, detail="Receiver not found")
    
    if not content.strip():
        raise HTTPException(status_code=400, detail="Message content cannot be empty")
    
    message = Message(
        sender_id=current_user.id,
        receiver_id=receiver_id,
        content=content.strip(),
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


@router.get("/conversation/{other_user_id}")
def get_conversation(
    other_user_id: uuid.UUID,
    limit: int = Query(default=50, le=100),
    offset: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get messages between current user and another user."""
    messages = db.query(Message).filter(
        or_(
            and_(Message.sender_id == current_user.id, Message.receiver_id == other_user_id),
            and_(Message.sender_id == other_user_id, Message.receiver_id == current_user.id),
        )
    ).order_by(Message.created_at.desc()).offset(offset).limit(limit).all()
    
    total = db.query(Message).filter(
        or_(
            and_(Message.sender_id == current_user.id, Message.receiver_id == other_user_id),
            and_(Message.sender_id == other_user_id, Message.receiver_id == current_user.id),
        )
    ).count()
    
    # Reverse to show oldest first
    messages.reverse()
    
    return {
        "items": [{
            "id": str(m.id),
            "sender_id": str(m.sender_id),
            "receiver_id": str(m.receiver_id),
            "content": m.content,
            "read_at": m.read_at.isoformat() if m.read_at else None,
            "created_at": m.created_at.isoformat(),
            "is_mine": m.sender_id == current_user.id,
        } for m in messages],
        "total": total,
    }


@router.get("/conversations")
def list_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List all conversations for the current user."""
    # Get distinct other users from messages
    sent_ids = db.query(Message.receiver_id).filter(Message.sender_id == current_user.id).distinct().all()
    received_ids = db.query(Message.sender_id).filter(Message.receiver_id == current_user.id).distinct().all()
    
    other_ids = set(s[0] for s in sent_ids) | set(r[0] for r in received_ids)
    
    conversations = []
    for other_id in other_ids:
        other_user = db.query(User).filter(User.id == other_id).first()
        if not other_user:
            continue
        
        # Get last message
        last_msg = db.query(Message).filter(
            or_(
                and_(Message.sender_id == current_user.id, Message.receiver_id == other_id),
                and_(Message.sender_id == other_id, Message.receiver_id == current_user.id),
            )
        ).order_by(Message.created_at.desc()).first()
        
        # Count unread
        unread = db.query(Message).filter(
            Message.sender_id == other_id,
            Message.receiver_id == current_user.id,
            Message.read_at == None,
        ).count()
        
        conversations.append({
            "user_id": str(other_id),
            "user_name": other_user.name,
            "user_role": other_user.role.value if other_user.role else "unknown",
            "last_message": last_msg.content if last_msg else "",
            "last_message_at": last_msg.created_at.isoformat() if last_msg else "",
            "unread_count": unread,
        })
    
    conversations.sort(key=lambda c: c["last_message_at"], reverse=True)
    return {"items": conversations, "total": len(conversations)}


@router.put("/{message_id}/read")
def mark_as_read(
    message_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Mark a message as read."""
    message = db.query(Message).filter(
        Message.id == message_id,
        Message.receiver_id == current_user.id,
    ).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    from datetime import datetime
    message.read_at = datetime.utcnow()
    db.commit()
    return {"status": "ok"}


@router.get("/unread/count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get total unread message count."""
    count = db.query(Message).filter(
        Message.receiver_id == current_user.id,
        Message.read_at == None,
    ).count()
    return {"count": count}