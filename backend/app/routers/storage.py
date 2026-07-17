"""
Storage router.

Uploads files to a configured S3-compatible bucket or other object storage service,
with local fallback if not configured.
"""

import re
import os
from pathlib import Path
from typing import Literal

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.core.config import settings
from app.core.deps import get_current_user
from app.models.interview_system import User

router = APIRouter()

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_CONTENT_TYPES = {
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "image/jpeg",
    "image/png",
    "image/webp",
}

# Local storage directory (relative to backend root)
LOCAL_STORAGE_DIR = Path(__file__).parent.parent.parent / "uploads"


def _safe_filename(filename: str) -> str:
    stem = Path(filename).stem or "upload"
    suffix = Path(filename).suffix.lower()
    safe_stem = re.sub(r"[^a-zA-Z0-9_-]+", "-", stem).strip("-")[:80] or "upload"
    return f"{safe_stem}{suffix}"


def _is_s3_configured() -> bool:
    return bool(settings.STORAGE_ENDPOINT and settings.STORAGE_ACCESS_KEY and settings.STORAGE_SECRET_KEY)


def _get_s3_client():
    return boto3.client(
        "s3",
        endpoint_url=settings.STORAGE_ENDPOINT.rstrip("/"),
        aws_access_key_id=settings.STORAGE_ACCESS_KEY,
        aws_secret_access_key=settings.STORAGE_SECRET_KEY,
    )


def _save_file_locally(file_path: Path, content: bytes) -> None:
    file_path.parent.mkdir(parents=True, exist_ok=True)
    file_path.write_bytes(content)


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    kind: Literal["resume", "layoff_proof", "document"] = Form("document"),
    current_user: User = Depends(get_current_user),
):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="File must be 10MB or smaller")
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported file type")

    filename = f"{current_user.id}/{kind}/{_safe_filename(file.filename or 'upload')}"
    
    if _is_s3_configured():
        s3 = _get_s3_client()
        bucket = settings.STORAGE_BUCKET
        try:
            s3.put_object(
                Bucket=bucket,
                Key=filename,
                Body=content,
                ContentType=file.content_type,
            )
            url = f"{settings.STORAGE_ENDPOINT.rstrip('/')}/{bucket}/{filename}"
        except (BotoCoreError, ClientError) as exc:
            raise HTTPException(status_code=502, detail=f"Storage upload failed: {exc}")
    else:
        # Local fallback
        local_path = LOCAL_STORAGE_DIR / filename
        _save_file_locally(local_path, content)
        # Return local file URL (for demo purposes)
        url = f"/uploads/{filename}"

    return {
        "bucket": settings.STORAGE_BUCKET if _is_s3_configured() else "local",
        "key": filename,
        "url": url,
        "size": len(content),
        "mime_type": file.content_type,
    }
