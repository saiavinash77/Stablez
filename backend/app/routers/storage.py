"""
Storage router.

Keeps InsForge storage credentials on the backend and proxies uploads from the
frontend into the configured private bucket.
"""

import re
from pathlib import Path
from typing import Literal

import httpx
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


def _safe_filename(filename: str) -> str:
    stem = Path(filename).stem or "upload"
    suffix = Path(filename).suffix.lower()
    safe_stem = re.sub(r"[^a-zA-Z0-9_-]+", "-", stem).strip("-")[:80] or "upload"
    return f"{safe_stem}{suffix}"


@router.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    kind: Literal["resume", "layoff_proof", "document"] = Form("document"),
    current_user: User = Depends(get_current_user),
):
    if not settings.INSFORGE_API_KEY or not settings.INSFORGE_API_BASE_URL:
        raise HTTPException(status_code=500, detail="InsForge storage is not configured")

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Empty file")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=400, detail="File must be 10MB or smaller")
    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(status_code=400, detail="Unsupported file type")

    filename = f"{current_user.id}/{kind}/{_safe_filename(file.filename or 'upload')}"
    base_url = settings.INSFORGE_API_BASE_URL.rstrip("/")
    bucket = settings.STORAGE_BUCKET

    async with httpx.AsyncClient(timeout=60.0) as client:
        response = await client.put(
            f"{base_url}/api/storage/buckets/{bucket}/objects/{filename}",
            headers={"Authorization": f"Bearer {settings.INSFORGE_API_KEY}"},
            files={"file": (filename, content, file.content_type)},
        )

    if response.status_code >= 400:
        raise HTTPException(
            status_code=502,
            detail=f"InsForge upload failed: {response.text}",
        )

    payload = response.json()
    url = payload.get("url", "")
    return {
        "bucket": payload.get("bucket", bucket),
        "key": payload.get("key", filename),
        "url": f"{base_url}{url}" if url.startswith("/") else url,
        "size": payload.get("size", len(content)),
        "mime_type": payload.get("mimeType", file.content_type),
    }
