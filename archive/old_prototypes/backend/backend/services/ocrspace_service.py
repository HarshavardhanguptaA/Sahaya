"""TOOL 3: OCR.space (image / PDF to text).

Free plan limits: 1 MB max file size, 500 requests/day, PDFs limited to 3 pages.

Self-test:  python -m backend.services.ocrspace_service path/to/image.jpg [eng]
"""
import sys
import requests
from backend import config

API_URL = "https://api.ocr.space/parse/image"
MAX_BYTES = 1024 * 1024  # free-plan limit


def extract(file_bytes: bytes, filename: str = "upload.jpg",
            content_type: str = "image/jpeg", language: str = "eng") -> dict:
    """Run OCR and return {"text": str, "pages": int}."""
    if not config.OCRSPACE_API_KEY:
        raise RuntimeError("OCRSPACE_API_KEY is not set in .env")
    if len(file_bytes) > MAX_BYTES:
        raise RuntimeError("File is larger than 1 MB (OCR.space free plan limit). "
                           "Use a smaller image or compress it.")
    data = {
        "language": language,
        "OCREngine": config.OCRSPACE_ENGINE,
        "isOverlayRequired": "false",
        "scale": "true",
        "detectOrientation": "true",
    }
    if content_type == "application/pdf" or filename.lower().endswith(".pdf"):
        data["filetype"] = "PDF"
    resp = requests.post(
        API_URL,
        headers={"apikey": config.OCRSPACE_API_KEY},
        data=data,
        files={"file": (filename, file_bytes, content_type)},
        timeout=120,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"OCR.space error {resp.status_code}: {resp.text}")
    j = resp.json()
    if j.get("IsErroredOnProcessing"):
        err = j.get("ErrorMessage") or j.get("ErrorDetails") or "unknown error"
        if isinstance(err, list):
            err = "; ".join(map(str, err))
        raise RuntimeError(f"OCR.space: {err}")
    results = j.get("ParsedResults") or []
    text = "\n".join(r.get("ParsedText", "") for r in results).strip()
    return {"text": text, "pages": len(results)}


if __name__ == "__main__":
    path = sys.argv[1]
    lang = sys.argv[2] if len(sys.argv) > 2 else "eng"
    ctype = "application/pdf" if path.lower().endswith(".pdf") else "image/jpeg"
    with open(path, "rb") as f:
        print(extract(f.read(), path.replace("\\", "/").split("/")[-1], ctype, lang)["text"])
