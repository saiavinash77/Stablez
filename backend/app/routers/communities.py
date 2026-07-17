"""
Communities Router — Role-based communities + Stories of Work feed.

Endpoints:
- GET    /communities              — list all communities
- POST   /communities              — create a community (any authenticated user)
- GET    /communities/{id}         — get community detail + posts
- POST   /communities/{id}/join    — join community
- POST   /communities/{id}/leave   — leave community
- GET    /communities/{id}/posts   — list posts in community
- POST   /posts                    — create a post (Story of Work)
- POST   /posts/{id}/like          — toggle like on post
- POST   /posts/{id}/comment       — add comment to post
- GET    /feed                     — personal feed (posts from joined communities)
- GET    /communities/suggest      — suggest communities based on user skills
"""

import re
import uuid
from datetime import datetime
from typing import Optional, List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy.orm.attributes import flag_modified

from app.db.session import get_db
from app.core.deps import get_current_user, require_role
from app.models.interview_system import (
    User, CandidateProfile, Community, CommunityPost, CommunityMembership,
)
from app.schemas.interview_system import (
    CommunityCreate, CommunityOut, CommunityListOut,
    CommunityPostCreate, CommunityPostOut, CommunityPostListOut, FeedOut,
    PostComment,
)

router = APIRouter()


# ---------- Helpers ----------

def _community_out(community: Community, user_id: uuid.UUID, db: Session) -> CommunityOut:
    is_member = db.query(CommunityMembership).filter(
        CommunityMembership.community_id == community.id,
        CommunityMembership.user_id == user_id
    ).first() is not None
    return CommunityOut(
        id=community.id,
        name=community.name,
        slug=community.slug,
        description=community.description,
        skill_tags=community.skill_tags or [],
        member_count=community.member_count or 0,
        created_at=community.created_at,
        is_member=is_member,
    )


def _post_out(post: CommunityPost, current_user_id: uuid.UUID, db: Session) -> CommunityPostOut:
    user = db.query(User).filter(User.id == post.user_id).first()
    community = db.query(Community).filter(Community.id == post.community_id).first()
    candidate_profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == post.user_id).first()
    likes = post.likes or []
    comments = post.comments or []
    formatted_comments = []
    for c in comments:
        c_user = db.query(User).filter(User.id == c.get("user_id")).first()
        formatted_comments.append(PostComment(
            user_id=str(c.get("user_id", "")),
            user_name=c_user.name if c_user else "Unknown",
            content=c.get("content", ""),
            created_at=c.get("created_at", datetime.utcnow()),
        ))
    return CommunityPostOut(
        id=post.id,
        community_id=post.community_id,
        user_id=post.user_id,
        content=post.content,
        media_urls=post.media_urls or [],
        likes_count=post.likes_count or 0,
        comments_count=post.comments_count or 0,
        comments=formatted_comments,
        created_at=post.created_at,
        user_name=user.name if user else "Unknown",
        user_profession=candidate_profile.profession if candidate_profile else None,
        user_last_company=candidate_profile.last_company if candidate_profile else None,
        community_name=community.name if community else "",
        is_liked=str(current_user_id) in [str(l) for l in likes],
    )


def _generate_slug(name: str) -> str:
    slug = re.sub(r'[^\w\s-]', '', name.lower())
    slug = re.sub(r'[\s]+', '-', slug)
    return slug[:200]


# ---------- Communities ----------

@router.get("", response_model=CommunityListOut)
def list_communities(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = db.query(Community)
    if search:
        query = query.filter(
            Community.name.ilike(f"%{search}%") |
            Community.description.ilike(f"%{search}%")
        )
    communities = query.order_by(Community.member_count.desc()).all()
    return CommunityListOut(
        items=[_community_out(c, current_user.id, db) for c in communities],
        total=len(communities),
    )


@router.post("", response_model=CommunityOut)
def create_community(
    payload: CommunityCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Check if name exists
    existing = db.query(Community).filter(Community.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=400, detail="Community with this name already exists")
    
    slug = _generate_slug(payload.name)
    # Check slug uniqueness
    slug_conflict = db.query(Community).filter(Community.slug == slug).first()
    if slug_conflict:
        slug = f"{slug}-{uuid.uuid4().hex[:6]}"
    
    community = Community(
        name=payload.name,
        slug=slug,
        description=payload.description,
        skill_tags=payload.skill_tags or [],
        member_count=1,
    )
    db.add(community)
    db.flush()  # get id without committing
    
    # Auto-join creator as admin in same transaction
    membership = CommunityMembership(
        community_id=community.id,
        user_id=current_user.id,
        role="admin",
    )
    db.add(membership)
    db.commit()
    db.refresh(community)
    
    return _community_out(community, current_user.id, db)


@router.get("/{community_id}", response_model=CommunityOut)
def get_community(
    community_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    community = db.query(Community).filter(Community.id == community_id).first()
    if not community:
        raise HTTPException(status_code=404, detail="Community not found")
    return _community_out(community, current_user.id, db)


@router.post("/{community_id}/join")
def join_community(
    community_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    community = db.query(Community).filter(Community.id == community_id).first()
    if not community:
        raise HTTPException(status_code=404, detail="Community not found")
    
    existing = db.query(CommunityMembership).filter(
        CommunityMembership.community_id == community_id,
        CommunityMembership.user_id == current_user.id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Already a member")
    
    membership = CommunityMembership(
        community_id=community_id,
        user_id=current_user.id,
        role="member",
    )
    db.add(membership)
    community.member_count = (community.member_count or 0) + 1
    db.commit()
    db.refresh(community)
    
    return {"status": "joined", "community_id": str(community_id)}


@router.post("/{community_id}/leave")
def leave_community(
    community_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    community = db.query(Community).filter(Community.id == community_id).first()
    if not community:
        raise HTTPException(status_code=404, detail="Community not found")
    
    membership = db.query(CommunityMembership).filter(
        CommunityMembership.community_id == community_id,
        CommunityMembership.user_id == current_user.id
    ).first()
    if not membership:
        raise HTTPException(status_code=400, detail="Not a member")
    
    db.delete(membership)
    community.member_count = max(0, (community.member_count or 0) - 1)
    db.commit()
    db.refresh(community)
    
    return {"status": "left", "community_id": str(community_id)}


# ---------- Posts ----------

@router.get("/{community_id}/posts", response_model=CommunityPostListOut)
def list_posts(
    community_id: uuid.UUID,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    community = db.query(Community).filter(Community.id == community_id).first()
    if not community:
        raise HTTPException(status_code=404, detail="Community not found")
    
    posts = db.query(CommunityPost).filter(
        CommunityPost.community_id == community_id
    ).order_by(CommunityPost.created_at.desc()).offset(offset).limit(limit).all()
    
    return CommunityPostListOut(
        items=[_post_out(p, current_user.id, db) for p in posts],
        total=db.query(CommunityPost).filter(CommunityPost.community_id == community_id).count(),
    )


@router.post("/posts", response_model=CommunityPostOut)
def create_post(
    payload: CommunityPostCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    community = db.query(Community).filter(Community.id == payload.community_id).first()
    if not community:
        raise HTTPException(status_code=404, detail="Community not found")
    
    # Check if user is a member
    membership = db.query(CommunityMembership).filter(
        CommunityMembership.community_id == payload.community_id,
        CommunityMembership.user_id == current_user.id
    ).first()
    if not membership:
        raise HTTPException(status_code=403, detail="Join the community before posting")
    
    post = CommunityPost(
        community_id=payload.community_id,
        user_id=current_user.id,
        content=payload.content,
        media_urls=payload.media_urls or [],
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    
    return _post_out(post, current_user.id, db)


@router.post("/posts/{post_id}/like")
def toggle_like(
    post_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Check membership
    membership = db.query(CommunityMembership).filter(
        CommunityMembership.community_id == post.community_id,
        CommunityMembership.user_id == current_user.id
    ).first()
    if not membership:
        raise HTTPException(status_code=403, detail="Join the community before liking")
    
    likes = post.likes or []
    user_id_str = str(current_user.id)
    likes_str = [str(l) for l in likes]
    
    if user_id_str in likes_str:
        # Unlike
        likes = [l for l in likes if str(l) != user_id_str]
        post.likes_count = max(0, (post.likes_count or 0) - 1)
        liked = False
    else:
        # Like
        likes.append(current_user.id)
        post.likes_count = (post.likes_count or 0) + 1
        liked = True
    
    post.likes = likes
    flag_modified(post, "likes")
    db.commit()
    db.refresh(post)
    
    return {"liked": liked, "likes_count": post.likes_count}


@router.post("/posts/{post_id}/comment")
def add_comment(
    post_id: uuid.UUID,
    content: str = Query(..., min_length=1, max_length=2000),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    post = db.query(CommunityPost).filter(CommunityPost.id == post_id).first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")
    
    # Check membership
    membership = db.query(CommunityMembership).filter(
        CommunityMembership.community_id == post.community_id,
        CommunityMembership.user_id == current_user.id
    ).first()
    if not membership:
        raise HTTPException(status_code=403, detail="Join the community before commenting")
    
    comments = post.comments or []
    comments.append({
        "user_id": str(current_user.id),
        "content": content,
        "created_at": datetime.utcnow().isoformat(),
    })
    post.comments = comments
    post.comments_count = (post.comments_count or 0) + 1
    flag_modified(post, "comments")
    db.commit()
    db.refresh(post)
    
    return _post_out(post, current_user.id, db)


# ---------- Feed ----------

@router.get("/feed", response_model=FeedOut)
def get_feed(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get posts from communities the user is a member of, plus their own posts."""
    # Get community IDs the user is a member of
    memberships = db.query(CommunityMembership).filter(
        CommunityMembership.user_id == current_user.id
    ).all()
    community_ids = [m.community_id for m in memberships]
    
    # If not in any communities, only show own posts
    if not community_ids:
        query = db.query(CommunityPost).filter(
            CommunityPost.user_id == current_user.id
        ).order_by(CommunityPost.created_at.desc())
    else:
        # Query posts from those communities + own posts
        query = db.query(CommunityPost).filter(
            (CommunityPost.community_id.in_(community_ids)) |
            (CommunityPost.user_id == current_user.id)
        ).order_by(CommunityPost.created_at.desc())
    
    total = query.count()
    posts = query.offset(offset).limit(limit).all()
    
    return FeedOut(
        items=[_post_out(p, current_user.id, db) for p in posts],
        total=total,
    )


# ---------- Suggestions ----------

@router.get("/communities/suggest", response_model=CommunityListOut)
def suggest_communities(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Suggest communities based on user's skills."""
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == current_user.id).first()
    user_skills = []
    if profile and profile.skills:
        user_skills = (
            (profile.skills.get("strong") or []) +
            (profile.skills.get("mid") or []) +
            (profile.skills.get("weak") or [])
        )
    
    # Get already joined communities
    memberships = db.query(CommunityMembership).filter(
        CommunityMembership.user_id == current_user.id
    ).all()
    joined_ids = [m.community_id for m in memberships]
    
    # Find communities with matching skill tags
    query = db.query(Community)
    if joined_ids:
        query = query.filter(Community.id.notin_(joined_ids))
    
    communities = query.all()
    
    # Score by skill match
    scored = []
    for c in communities:
        tags = [t.lower() for t in (c.skill_tags or [])]
        score = sum(1 for s in user_skills if s.lower() in tags)
        scored.append((score, c))
    
    scored.sort(key=lambda x: x[0], reverse=True)
    
    return CommunityListOut(
        items=[_community_out(c, current_user.id, db) for _, c in scored[:10]],
        total=len(scored),
    )
