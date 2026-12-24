"""
TruthLens AI — Python FastAPI OCR Service
-----------------------------------------
Provides image preprocessing and EasyOCR text extraction for news screenshots,
portrait captures, and social media posts.
"""

from __future__ import annotations

import os
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware

from .ocr_service import ALLOWED_EXTENSIONS, run_ocr_extraction

app = FastAPI(
    title="TruthLens AI Python OCR Service",
    version="1.0.0",
    description="Image preprocessing and EasyOCR extraction service for TruthLens AI.",
)

default_origins = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"
cors_origins = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", default_origins).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check() -> dict[str, str]:
    """Readiness check for the frontend and local health probing."""
    return {"status": "ok", "engine": "EasyOCR (Python)"}


@app.post("/api/ocr/extract")
async def extract_news_text(file: UploadFile = File(...)) -> dict:
    """Validate uploaded image, run OpenCV preprocessing + EasyOCR, and return structured text."""
    filename = file.filename or "uploaded-image.png"
    ext = Path(filename).suffix.lower()
    content_type = (file.content_type or "").lower()

    allowed_mimes = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    if ext not in ALLOWED_EXTENSIONS and content_type not in allowed_mimes:
        raise HTTPException(
            status_code=400,
            detail="Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP file.",
        )

    image_bytes = await file.read()

    try:
        result = await run_in_threadpool(run_ocr_extraction, image_bytes, filename)
        return result
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"OCR processing failed: {exc}",
        ) from exc
