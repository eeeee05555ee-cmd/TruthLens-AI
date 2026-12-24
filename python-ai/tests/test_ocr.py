"""
Automated test suite for TruthLens AI Python EasyOCR preprocessing & extraction.
Tests portrait news screenshots, small social media images, EXIF orientation,
blank/noisy garbage-rejection cases, and FastAPI handler validation.
"""

from __future__ import annotations

import asyncio
import io
import sys
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from starlette.datastructures import Headers

# Allow running directly as python tests/test_ocr.py
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.main import extract_news_text, health_check  # noqa: E402
from app.ocr_service import _is_garbage_fragment, run_ocr_extraction  # noqa: E402


def _load_font(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def make_portrait_toi_style_screenshot() -> bytes:
    """Create a realistic portrait (720x1280) Times of India-style news screenshot."""
    img = Image.new("RGB", (720, 1280), (16, 20, 28))
    draw = ImageDraw.Draw(img)

    f_status = _load_font(18)
    f_brand = _load_font(22, bold=True)
    f_headline = _load_font(34, bold=True)
    f_body = _load_font(24)

    draw.text((28, 16), "9:41", fill=(200, 210, 220), font=f_status)
    draw.text((620, 16), "5G 88%", fill=(200, 210, 220), font=f_status)
    draw.rectangle([0, 56, 720, 118], fill=(180, 28, 34))
    draw.text((28, 74), "THE TIMES OF INDIA", fill=(255, 255, 255), font=f_brand)

    # Simulated sky photo with flying silhouette (triggers garbage in naive OCR)
    draw.rectangle([28, 140, 692, 540], fill=(108, 138, 178))
    draw.polygon([(220, 310), (355, 260), (485, 315), (365, 305), (340, 360)], fill=(38, 42, 50))
    draw.ellipse([120, 190, 260, 240], fill=(195, 205, 218))
    draw.ellipse([430, 380, 600, 440], fill=(185, 198, 214))

    # Headline (large bold white-on-dark)
    draw.text(
        (28, 575),
        "'Pterodactyl' sighting in Mexico",
        fill=(248, 250, 252),
        font=f_headline,
    )
    draw.text(
        (28, 622),
        "reignites mystery of prehistoric flyers.",
        fill=(248, 250, 252),
        font=f_headline,
    )

    body_lines = [
        "A viral video captured in northern Mexico sparked intense",
        "debate online after viewers claimed the winged silhouette",
        "resembled a prehistoric flying reptile soaring overhead.",
        "Wildlife researchers cautioned that forced perspective and",
        "digital edits often distort large wading birds in flight.",
    ]
    y = 700
    for line in body_lines:
        draw.text((28, y), line, fill=(212, 220, 232), font=f_body)
        y += 38

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=88)
    return buf.getvalue()


def make_small_social_image() -> bytes:
    """Create a small low-res (480x260) social media claim image to test upscaling + sharpening."""
    img = Image.new("RGB", (480, 260), (245, 247, 250))
    draw = ImageDraw.Draw(img)
    f_head = _load_font(20, bold=True)
    f_body = _load_font(15)

    draw.text((20, 24), "University Study Confirms 34% Drop in Grid Losses", fill=(15, 23, 42), font=f_head)
    draw.text((20, 74), "Researchers published peer-reviewed findings on Tuesday", fill=(51, 65, 85), font=f_body)
    draw.text((20, 102), "showing upgraded storage batteries cut winter outages.", fill=(51, 65, 85), font=f_body)

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def make_exif_rotated_image() -> bytes:
    """Create an image rotated 90 degrees with EXIF orientation tag 6 to verify auto-upright."""
    img = Image.new("RGB", (760, 320), (255, 255, 255))
    draw = ImageDraw.Draw(img)
    f_head = _load_font(28, bold=True)
    draw.text((30, 80), "Official Climate Report Released", fill=(15, 23, 42), font=f_head)
    draw.text((30, 140), "Data confirms global solar capacity rose in 2025.", fill=(30, 41, 59), font=_load_font(22))

    rotated = img.rotate(90, expand=True)
    exif = Image.Exif()
    exif[0x0112] = 6

    buf = io.BytesIO()
    rotated.save(buf, format="JPEG", exif=exif.tobytes())
    return buf.getvalue()


def make_blank_noisy_image() -> bytes:
    """Create an image with pure visual noise / smudges and zero readable words."""
    img = Image.new("RGB", (500, 400), (120, 140, 165))
    draw = ImageDraw.Draw(img)
    draw.line([(40, 80), (420, 260)], fill=(45, 50, 58), width=6)
    draw.arc([120, 100, 360, 290], start=15, end=190, fill=(30, 35, 42), width=4)
    img = img.filter(ImageFilter.GaussianBlur(radius=2))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


async def _test_fastapi_handlers(toi_bytes: bytes) -> None:
    health = await health_check()
    assert health["status"] == "ok"

    upload = UploadFile(
        file=io.BytesIO(toi_bytes),
        filename="toi-portrait-demo.jpg",
        headers=Headers({"content-type": "image/jpeg"}),
    )
    body = await extract_news_text(upload)
    assert body["success"] is True
    assert body["ocr_confidence"] > 50

    bad_upload = UploadFile(
        file=io.BytesIO(b"not an image"),
        filename="notes.txt",
        headers=Headers({"content-type": "text/plain"}),
    )
    try:
        await extract_news_text(bad_upload)
        raise AssertionError("Expected HTTPException for invalid file format")
    except HTTPException as exc:
        assert exc.status_code == 400


def run_all_tests() -> None:
    print("1) Testing garbage fragment detector...")
    assert _is_garbage_fragment("a=i=", 0.45) is True
    assert _is_garbage_fragment("x J RN", 0.50) is True
    assert _is_garbage_fragment("'Pterodactyl' sighting in Mexico", 0.88) is False

    print("2) Testing portrait TOI-style screenshot (dark-mode + photo + punctuation)...")
    toi_bytes = make_portrait_toi_style_screenshot()
    toi_res = run_ocr_extraction(toi_bytes, "toi-portrait-demo.jpg")
    print("   Headline:", repr(toi_res["headline"]))
    print("   Article :", repr(toi_res["article_text"]))
    print("   Conf    :", toi_res["ocr_confidence"], "| Unreadable:", toi_res["is_unreadable"])
    assert not toi_res["is_unreadable"]
    assert "mexico" in (toi_res["headline"] + " " + toi_res["article_text"]).lower()
    assert "pterodactyl" in (toi_res["headline"] + " " + toi_res["article_text"]).lower()
    assert "a=i=" not in toi_res["raw_text"]

    print("3) Testing small social media image upscaling + sharpening...")
    small_bytes = make_small_social_image()
    small_res = run_ocr_extraction(small_bytes, "small-social.png")
    print("   Headline:", repr(small_res["headline"]), "| Conf:", small_res["ocr_confidence"])
    assert "resize_upscale" in small_res["preprocessing_applied"]
    assert "grid" in (small_res["headline"] + " " + small_res["article_text"]).lower()

    print("4) Testing EXIF orientation auto-correction...")
    exif_bytes = make_exif_rotated_image()
    exif_res = run_ocr_extraction(exif_bytes, "rotated-exif.jpg")
    print("   Extracted:", repr(exif_res["raw_text"]), "| Conf:", exif_res["ocr_confidence"])
    assert "climate" in exif_res["raw_text"].lower()

    print("5) Testing blank/noisy non-text image (must NOT return garbage)...")
    noisy_bytes = make_blank_noisy_image()
    noisy_res = run_ocr_extraction(noisy_bytes, "blank-noise.png")
    print("   Unreadable:", noisy_res["is_unreadable"], "| Conf:", noisy_res["ocr_confidence"])
    assert noisy_res["is_unreadable"] is True
    assert noisy_res["headline"] == "" and noisy_res["article_text"] == ""

    print("6) Testing FastAPI handlers...")
    asyncio.run(_test_fastapi_handlers(toi_bytes))

    print("\nALL PYTHON OCR PIPELINE TESTS PASSED!")


if __name__ == "__main__":
    run_all_tests()
