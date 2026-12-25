"""Application settings. Process environment takes precedence over the local .env."""
import os
import shutil
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]


def settings():
    local = {}
    path = ROOT / ".env"
    if path.is_file():
        for number, line in enumerate(path.read_text(encoding="utf-8-sig").splitlines(), 1):
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            key, sep, value = line.partition("=")
            if not sep or not key.strip().isidentifier():
                raise ValueError(f"Invalid .env assignment on line {number}")
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                value = value[1:-1]
            local[key.strip()] = value

    def get(key, default=""):
        return os.environ.get(key, local.get(key, default))

    def number(key, default):
        value = int(get(key, str(default)))
        if value < 1:
            raise ValueError(f"{key} must be positive")
        return value

    def camera_url(key, default):
        url = get(key, default)
        if url:
            parsed = urlsplit(url)
            if (parsed.scheme not in {"http", "https"} or not parsed.hostname
                    or parsed.username or parsed.password or parsed.query
                    or parsed.fragment or any(c.isspace() for c in url)):
                raise ValueError(f"{key} must be an HTTP(S) URL without credentials or query")
        return url

    fallback = Path("C:/Program Files/Tesseract-OCR/tesseract.exe")
    tesseract = shutil.which("tesseract") or (str(fallback) if fallback.is_file() else "")
    port = number("APP_PORT", 5000)
    if port > 65535:
        raise ValueError("APP_PORT must be at most 65535")
    return dict(
        APP_HOST=get("APP_HOST", "127.0.0.1"), APP_PORT=port,
        APP_DEBUG=get("APP_DEBUG", "false").lower() in {"1", "true", "yes"},
        YOLO_MODEL_PATH=ROOT / get("YOLO_MODEL_PATH", "yolo26n.pt"),
        TESSERACT_CMD=get("TESSERACT_CMD") or tesseract,
        TESSERACT_LANG=get("TESSERACT_LANG", "eng"),
        ESP32_CAMERA_URL=camera_url("ESP32_CAMERA_URL", "http://10.139.205.155/capture"),
        ESP32_STREAM_URL=camera_url("ESP32_STREAM_URL", "http://10.139.205.155:81/stream"),
        CAMERA_TIMEOUT_SECONDS=number("CAMERA_TIMEOUT_SECONDS", 10),
        ARDUINO_PORT=get("ARDUINO_PORT", "COM8" if os.name == "nt" else ""),
        ARDUINO_BAUD_RATE=number("ARDUINO_BAUD_RATE", 115200),
        MAX_CONTENT_LENGTH=number("MAX_UPLOAD_BYTES", 20 * 1024 * 1024),
        LOG_LEVEL=get("LOG_LEVEL", "INFO"),
        ELEVENLABS_API_KEY=get("ELEVENLABS_API_KEY"),
        ELEVENLABS_VOICE_ID=get("ELEVENLABS_VOICE_ID", "JBFqnCBsd6RMkjVDRZzb"),
        ELEVENLABS_TTS_MODEL=get("ELEVENLABS_TTS_MODEL", "eleven_multilingual_v2"),
        ELEVENLABS_STT_MODEL=get("ELEVENLABS_STT_MODEL", "scribe_v1"),
        OCRSPACE_API_KEY=get("OCRSPACE_API_KEY") or get("OCR_SPACE_API_KEY"),
        OCRSPACE_ENGINE=get("OCRSPACE_ENGINE", "2"),
    )
