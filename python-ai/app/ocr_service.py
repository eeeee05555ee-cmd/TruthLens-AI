"""
Image Preprocessing & EasyOCR Extraction Service
----------------------------------------------
Handles portrait news screenshots, social media captures, and newspaper clippings.
Applies orientation correction, smart resizing, contrast enhancement (LAB CLAHE),
sharpening, adaptive thresholding, and strict garbage filtering before returning
structured headline + article text and calibrated OCR confidence.
"""

from __future__ import annotations

import io
import re
from dataclasses import dataclass
from pathlib import Path
from threading import Lock
from typing import Any

import cv2
import easyocr
import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_BYTES = 15 * 1024 * 1024  # 15 MB

# Allowed standard English punctuation in news headlines/articles
STANDARD_PUNCT = set("'\".,?!:;()-/%&+$’‘“”—–")
MOBILE_CHROME_TOKENS = {
    "4g", "5g", "lte", "wifi", "wi-fi", "volte", "hd", "live", "menu", "share",
    "follow", "subscribe", "advertisement", "ad", "home", "search",
}

MODEL_ROOT_DIR = Path(__file__).resolve().parents[1] / "models"
_reader_lock = Lock()
_reader_instance: easyocr.Reader | None = None


def get_ocr_reader() -> easyocr.Reader:
    """Lazy-load and cache a single EasyOCR English reader instance inside python-ai/models."""
    global _reader_instance
    if _reader_instance is None:
        with _reader_lock:
            if _reader_instance is None:
                _reader_instance = easyocr.Reader(
                    ["en"],
                    gpu=False,
                    model_storage_directory=str(MODEL_ROOT_DIR / "model"),
                    user_network_directory=str(MODEL_ROOT_DIR / "user_network"),
                    verbose=False,
                )
    return _reader_instance


@dataclass
class DetectedLine:
    text: str
    confidence: float
    x_min: float
    y_min: float
    x_max: float
    y_max: float

    @property
    def height(self) -> float:
        return max(1.0, self.y_max - self.y_min)

    @property
    def y_center(self) -> float:
        return (self.y_min + self.y_max) / 2.0


def _decode_and_orient_image(image_bytes: bytes) -> tuple[np.ndarray, dict[str, int], list[str]]:
    """Decode raw bytes safely with PIL, apply EXIF orientation, and convert to BGR."""
    steps: list[str] = []
    if not image_bytes:
        raise ValueError("Uploaded image file is empty.")
    if len(image_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Image exceeds 15 MB size limit.")

    try:
        pil_img = Image.open(io.BytesIO(image_bytes))
        pil_img.load()
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise ValueError("Could not decode image. Please upload a valid JPG, JPEG, PNG, or WEBP file.") from exc

    # Correct camera/screenshot EXIF orientation
    oriented = ImageOps.exif_transpose(pil_img)
    steps.append("exif_orientation")

    # Flatten alpha channel onto clean white background if PNG/WEBP has transparency
    if oriented.mode in ("RGBA", "LA") or (oriented.mode == "P" and "transparency" in oriented.info):
        rgba = oriented.convert("RGBA")
        background = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
        oriented = Image.alpha_composite(background, rgba).convert("RGB")
    elif oriented.mode != "RGB":
        oriented = oriented.convert("RGB")

    rgb = np.array(oriented)
    if rgb.ndim != 3 or rgb.shape[0] < 16 or rgb.shape[1] < 16:
        raise ValueError("Image dimensions are too small or invalid.")

    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    orig_dims = {"width": int(bgr.shape[1]), "height": int(bgr.shape[0])}
    return bgr, orig_dims, steps


def _resize_for_ocr(bgr: np.ndarray) -> tuple[np.ndarray, list[str]]:
    """Resize small screenshots up for crisp text detection while capping giant photos."""
    h, w = bgr.shape[:2]
    steps: list[str] = []

    if w < 1050 or h < 700:
        scale_w = 1280.0 / max(1, w)
        scale_h = 900.0 / max(1, h)
        scale = min(2.6, max(scale_w, scale_h))
        # Guard tall portrait images from becoming excessively large
        if max(h, w) * scale > 3400:
            scale = max(1.0, 3400.0 / max(h, w))
        if scale > 1.05:
            new_w = max(1, int(round(w * scale)))
            new_h = max(1, int(round(h * scale)))
            bgr = cv2.resize(bgr, (new_w, new_h), interpolation=cv2.INTER_CUBIC)
            steps.append("resize_upscale")
    elif max(h, w) > 2600:
        scale = 2600.0 / max(h, w)
        new_w = max(1, int(round(w * scale)))
        new_h = max(1, int(round(h * scale)))
        bgr = cv2.resize(bgr, (new_w, new_h), interpolation=cv2.INTER_AREA)
        steps.append("resize_normalize")

    return bgr, steps


def _enhance_contrast_and_sharpen(bgr: np.ndarray) -> tuple[np.ndarray, list[str]]:
    """Denoise compression artifacts, boost local contrast via LAB CLAHE, and sharpen."""
    steps: list[str] = []

    # Gentle edge-preserving denoise reduces JPEG compression ringing around text
    denoised = cv2.bilateralFilter(bgr, d=5, sigmaColor=30, sigmaSpace=30)

    # Local contrast enhancement on lightness channel only (preserves color & dark/light banners)
    lab = cv2.cvtColor(denoised, cv2.COLOR_BGR2LAB)
    l_ch, a_ch, b_ch = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(8, 8))
    l_enhanced = clahe.apply(l_ch)
    enhanced_bgr = cv2.cvtColor(cv2.merge([l_enhanced, a_ch, b_ch]), cv2.COLOR_LAB2BGR)
    steps.append("lab_clahe_contrast")

    # Unsharp masking to make thin / screenshot fonts crisp
    blurred = cv2.GaussianBlur(enhanced_bgr, (0, 0), sigmaX=1.15)
    sharpened = cv2.addWeighted(enhanced_bgr, 1.42, blurred, -0.42, 0)
    steps.append("unsharp_sharpen")

    return sharpened, steps


def _build_threshold_variant(sharpened_bgr: np.ndarray) -> tuple[np.ndarray, list[str]]:
    """Build an adaptive-threshold grayscale variant (inverting dark-mode backgrounds)."""
    steps = ["adaptive_threshold"]
    gray = cv2.cvtColor(sharpened_bgr, cv2.COLOR_BGR2GRAY)

    # Detect predominantly dark backgrounds (e.g., dark-mode news apps) and invert
    if float(np.mean(gray)) < 115.0:
        gray = 255 - gray
        steps.append("dark_mode_invert")

    thresh = cv2.adaptiveThreshold(
        gray,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY,
        blockSize=31,
        C=11,
    )
    return cv2.cvtColor(thresh, cv2.COLOR_GRAY2BGR), steps


def _is_garbage_fragment(text: str, conf: float) -> bool:
    """
    Detect non-text artifacts like 'a=i=', 'x J RN', repeated symbols,
    or isolated low-confidence gibberish from photographic textures.
    """
    cleaned = text.strip()
    if not cleaned:
        return True

    if conf < 0.22:
        return True

    letters = re.findall(r"[A-Za-z]", cleaned)
    digits = re.findall(r"[0-9]", cleaned)
    alnum_count = len(letters) + len(digits)

    if alnum_count == 0:
        return True

    non_space = [ch for ch in cleaned if not ch.isspace()]
    weird_chars = [
        ch for ch in non_space
        if not ch.isalnum() and ch not in STANDARD_PUNCT
    ]

    # Reject strings dominated by '=' / '|' / '~' / '@' / '#' artifacts (e.g., "a=i=")
    if non_space and (len(weird_chars) / len(non_space)) > 0.2:
        return True
    if "=" in cleaned and len(cleaned) <= 8:
        return True

    # Single-character or tiny fragment noise at low/medium confidence
    if len(cleaned) <= 2 and conf < 0.72 and not cleaned.isdigit():
        return True

    # Check isolated fragmented short tokens like "x J RN"
    tokens = cleaned.split()
    if len(tokens) >= 2 and all(len(re.sub(r"[^A-Za-z0-9]", "", t)) <= 2 for t in tokens):
        if conf < 0.78:
            return True

    # Reject pure consonant/symbol gibberish with low confidence (e.g., "xkcdq", "J RN")
    alpha_only = "".join(letters)
    if len(alpha_only) >= 3 and conf < 0.65:
        vowel_count = len(re.findall(r"[aeiouyAEIOUY]", alpha_only))
        if vowel_count == 0 and not alpha_only.isupper():
            return True
        if len(tokens) >= 2 and (vowel_count / max(1, len(alpha_only))) < 0.14:
            return True

    return False


def _clean_text_token(text: str) -> str:
    """Normalize irregular OCR spacing while preserving original words and punctuation."""
    s = re.sub(r"\s+", " ", text).strip()
    # Fix stray space before standard closing punctuation like "flyers ." -> "flyers."
    s = re.sub(r"\s+([,.;:!?])", r"\1", s)
    return s


def _group_boxes_into_lines(raw_results: list[Any], image_height: int) -> tuple[list[DetectedLine], int]:
    """Filter garbage detections and merge boxes that lie on the same horizontal reading line."""
    kept_boxes: list[DetectedLine] = []
    discarded_count = 0

    for item in raw_results:
        if not isinstance(item, (list, tuple)) or len(item) < 3:
            continue
        bbox, raw_text, conf = item[0], str(item[1] or ""), float(item[2] or 0.0)
        cleaned = _clean_text_token(raw_text)

        if _is_garbage_fragment(cleaned, conf):
            discarded_count += 1
            continue

        xs = [float(pt[0]) for pt in bbox]
        ys = [float(pt[1]) for pt in bbox]
        x_min, x_max = min(xs), max(xs)
        y_min, y_max = min(ys), max(ys)
        box_h = max(1.0, y_max - y_min)

        # Skip tiny mobile status-bar chrome in the top 5.5% of portrait screenshots
        is_top_chrome = (y_max / max(1, image_height)) < 0.055 and (box_h / max(1, image_height)) < 0.025
        lower = cleaned.lower().strip(".:| ")
        if is_top_chrome and (
            lower in MOBILE_CHROME_TOKENS
            or re.fullmatch(r"\d{1,2}:\d{2}(\s?(am|pm))?", lower)
            or re.fullmatch(r"\d{1,3}%", lower)
        ):
            continue

        kept_boxes.append(
            DetectedLine(
                text=cleaned,
                confidence=conf,
                x_min=x_min,
                y_min=y_min,
                x_max=x_max,
                y_max=y_max,
            )
        )

    if not kept_boxes:
        return [], discarded_count

    # Sort top-to-bottom, then cluster boxes sharing the same visual row
    kept_boxes.sort(key=lambda b: (b.y_center, b.x_min))
    rows: list[list[DetectedLine]] = []

    for box in kept_boxes:
        placed = False
        for row in rows:
            ref = row[0]
            tolerance = 0.58 * max(ref.height, box.height)
            if abs(box.y_center - ref.y_center) <= tolerance:
                row.append(box)
                placed = True
                break
        if not placed:
            rows.append([box])

    merged_lines: list[DetectedLine] = []
    for row in rows:
        row.sort(key=lambda b: b.x_min)
        merged_text = _clean_text_token(" ".join(b.text for b in row))
        total_chars = sum(len(b.text) for b in row) or 1
        weighted_conf = sum(b.confidence * len(b.text) for b in row) / total_chars
        merged_lines.append(
            DetectedLine(
                text=merged_text,
                confidence=weighted_conf,
                x_min=min(b.x_min for b in row),
                y_min=min(b.y_min for b in row),
                x_max=max(b.x_max for b in row),
                y_max=max(b.y_max for b in row),
            )
        )

    return merged_lines, discarded_count


def _score_pass(lines: list[DetectedLine]) -> float:
    """Compute a quality heuristic to choose between color-enhanced and thresholded passes."""
    if not lines:
        return 0.0
    total_chars = sum(len(re.sub(r"\s+", "", ln.text)) for ln in lines)
    avg_conf = sum(ln.confidence * len(ln.text) for ln in lines) / max(1, sum(len(ln.text) for ln in lines))
    return total_chars * (avg_conf ** 1.3)


def _split_headline_and_article(lines: list[DetectedLine]) -> tuple[str, str]:
    """
    Separate headline and article body using visual bounding-box font height
    and line structure.
    """
    if not lines:
        return "", ""

    # Filter trivial 1-word outlet chrome only when separating headline vs body
    substantive = [ln for ln in lines if len(ln.text.split()) >= 2 or len(ln.text) >= 10]
    working = substantive if substantive else lines

    if len(working) == 1:
        only = working[0].text
        if len(only) <= 180:
            return only, only
        return "", only

    heights = sorted(ln.height for ln in working)
    median_height = heights[len(heights) // 2]

    # Look for prominent large-font lines (typical of news headline banners)
    large_indices = [
        idx for idx, ln in enumerate(working)
        if ln.height >= median_height * 1.18 and len(ln.text) >= 8
    ]

    if large_indices:
        # Group contiguous large-font lines forming the main headline
        first_idx = large_indices[0]
        headline_parts = [working[first_idx].text]
        used_indices = {first_idx}

        for idx in range(first_idx + 1, len(working)):
            if idx in large_indices and (working[idx].y_min - working[idx - 1].y_max) <= working[idx].height * 1.4:
                headline_parts.append(working[idx].text)
                used_indices.add(idx)
            else:
                break

        headline = _clean_text_token(" ".join(headline_parts))
        body_parts = [ln.text for idx, ln in enumerate(working) if idx not in used_indices]
        article_text = _clean_text_token(" ".join(body_parts))
        return headline[:280], article_text or headline

    # Fallback when font heights are relatively uniform
    headline_parts = [working[0].text]
    body_start = 1
    if (
        len(working) > 2
        and len(working[0].text) < 55
        and len(working[1].text) < 85
        and not working[0].text.endswith((".", "!", "?"))
    ):
        headline_parts.append(working[1].text)
        body_start = 2

    headline = _clean_text_token(" ".join(headline_parts))
    article_text = _clean_text_token(" ".join(ln.text for ln in working[body_start:]))
    return headline[:280], article_text or headline


def run_ocr_extraction(image_bytes: bytes, filename: str = "uploaded-image") -> dict[str, Any]:
    """
    Execute complete preprocessing + EasyOCR extraction on uploaded image bytes.
    Never fabricates text when extraction fails.
    """
    bgr, orig_dims, steps = _decode_and_orient_image(image_bytes)
    resized_bgr, resize_steps = _resize_for_ocr(bgr)
    steps.extend(resize_steps)

    enhanced_bgr, enhance_steps = _enhance_contrast_and_sharpen(resized_bgr)
    steps.extend(enhance_steps)

    reader = get_ocr_reader()
    proc_h = int(enhanced_bgr.shape[0])

    # Pass 1: Contrast-enhanced + sharpened RGB/BGR (best for mixed photos & typography)
    raw_primary = reader.readtext(
        enhanced_bgr,
        detail=1,
        paragraph=False,
        width_ths=0.8,
        ycenter_ths=0.5,
        text_threshold=0.65,
        low_text=0.35,
    )
    lines_primary, discarded_primary = _group_boxes_into_lines(raw_primary, proc_h)
    score_primary = _score_pass(lines_primary)

    chosen_lines = lines_primary
    chosen_discarded = discarded_primary

    # Calculate preliminary confidence of pass 1
    primary_chars = sum(len(ln.text) for ln in lines_primary) or 1
    primary_conf = (
        sum(ln.confidence * len(ln.text) for ln in lines_primary) / primary_chars
        if lines_primary
        else 0.0
    )
    primary_words = sum(len(ln.text.split()) for ln in lines_primary)

    # Pass 2: Adaptive threshold / dark-mode inversion when pass 1 is weak
    if primary_words < 6 or primary_conf < 0.68:
        thresh_bgr, thresh_steps = _build_threshold_variant(enhanced_bgr)
        raw_thresh = reader.readtext(
            thresh_bgr,
            detail=1,
            paragraph=False,
            width_ths=0.8,
            ycenter_ths=0.5,
            text_threshold=0.65,
            low_text=0.35,
        )
        lines_thresh, discarded_thresh = _group_boxes_into_lines(raw_thresh, proc_h)
        score_thresh = _score_pass(lines_thresh)

        if score_thresh > score_primary * 1.08:
            chosen_lines = lines_thresh
            chosen_discarded = discarded_thresh
            steps.extend(thresh_steps)

    steps.append("garbage_filter")

    if not chosen_lines:
        return {
            "success": True,
            "engine": "EasyOCR (Python)",
            "filename": filename,
            "headline": "",
            "article_text": "",
            "raw_text": "",
            "ocr_confidence": 0,
            "is_low_confidence": True,
            "is_unreadable": True,
            "quality_warning": (
                "No readable news text could be extracted from this image. "
                "The image may be blank, too blurry, or contain non-text graphics. "
                "Please upload a clearer screenshot or enter the headline manually."
            ),
            "dimensions": orig_dims,
            "preprocessing_applied": steps,
            "line_count": 0,
        }

    raw_text = "\n".join(ln.text for ln in chosen_lines)
    headline, article_text = _split_headline_and_article(chosen_lines)

    # Accurate character-weighted confidence score (0-100) with noise penalty if many boxes discarded
    total_chars = sum(len(ln.text) for ln in chosen_lines) or 1
    weighted_conf = sum(ln.confidence * len(ln.text) for ln in chosen_lines) / total_chars

    total_boxes = len(chosen_lines) + chosen_discarded
    if total_boxes > 0 and chosen_discarded > len(chosen_lines):
        noise_ratio = chosen_discarded / total_boxes
        weighted_conf *= max(0.75, 1.0 - noise_ratio * 0.22)

    ocr_confidence = max(0, min(100, int(round(weighted_conf * 100))))

    alpha_chars = len(re.findall(r"[A-Za-z]", raw_text))
    word_count = len(raw_text.split())

    is_unreadable = alpha_chars < 8 or word_count < 2 or ocr_confidence < 32
    is_low_confidence = is_unreadable or ocr_confidence < 65 or word_count < 5

    quality_warning = ""
    if is_unreadable:
        quality_warning = (
            f"Extracted text is too noisy or incomplete (OCR confidence: {ocr_confidence}%). "
            "To avoid inaccurate analysis, please upload a sharper screenshot or type the headline manually."
        )
    elif ocr_confidence < 65:
        quality_warning = (
            f"Low OCR confidence ({ocr_confidence}%). Some characters may be inaccurate — "
            "please review and edit the extracted headline and text before analyzing."
        )
    elif word_count < 5:
        quality_warning = (
            "Only a short snippet was extracted. Review or expand the text below before analyzing."
        )

    return {
        "success": True,
        "engine": "EasyOCR (Python)",
        "filename": filename,
        "headline": "" if is_unreadable else headline,
        "article_text": "" if is_unreadable else article_text,
        "raw_text": "" if is_unreadable else raw_text,
        "ocr_confidence": ocr_confidence,
        "is_low_confidence": is_low_confidence,
        "is_unreadable": is_unreadable,
        "quality_warning": quality_warning,
        "dimensions": orig_dims,
        "preprocessing_applied": steps,
        "line_count": len(chosen_lines),
    }
