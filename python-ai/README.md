# TruthLens AI — Python OCR Service

FastAPI service powered by **OpenCV** image preprocessing and **EasyOCR** for extracting headlines and article text from news screenshots, social media images, and portrait captures.

## Windows Setup & Run Commands

1. Open **PowerShell** and go to the `python-ai` folder:
   ```powershell
   cd "c:\Users\allis\OneDrive\Desktop\ai news\python-ai"
   ```
2. Activate the virtual environment:
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```
3. Start the FastAPI OCR server on port `8000`:
   ```powershell
   uvicorn app.main:app --host 127.0.0.1 --port 8000
   ```

## Endpoints

- `GET /health` — Health check (`{"status":"ok","engine":"EasyOCR (Python)"}`)
- `POST /api/ocr/extract` — Accepts `multipart/form-data` image (`file`) and returns extracted `headline`, `article_text`, `ocr_confidence`, quality warnings, and applied preprocessing steps.
