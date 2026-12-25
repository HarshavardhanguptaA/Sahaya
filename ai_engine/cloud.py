"""Reusable prototype providers. Only an explicit caller may send content."""
from pathlib import PurePath

import requests

from backend.errors import ServiceError


class CloudServices:
    def __init__(self, settings, post=requests.post):
        self.config = settings
        self.post = post

    def _request(self, provider, key, url, *, json_response=False, **kwargs):
        if not self.config[key]:
            raise ServiceError(f"{provider} credentials are not configured.")
        header = "xi-api-key" if provider == "ElevenLabs" else "apikey"
        headers = {header: self.config[key], **kwargs.pop("headers", {})}
        try:
            response = self.post(url, headers=headers, **kwargs)
            if response.status_code != 200:
                raise ServiceError(f"{provider} returned HTTP {response.status_code}.")
            return response.json() if json_response else response.content
        except (requests.RequestException, ValueError):
            raise ServiceError(f"{provider} is unavailable or returned an invalid response.") from None

    def transcribe(self, audio, filename="audio.webm", content_type="audio/webm"):
        if not audio:
            raise ServiceError("Audio is required.")
        result = self._request(
            "ElevenLabs", "ELEVENLABS_API_KEY", "https://api.elevenlabs.io/v1/speech-to-text",
            json_response=True, data={"model_id": self.config["ELEVENLABS_STT_MODEL"]},
            files={"file": (PurePath(filename).name, audio, content_type)}, timeout=120,
        )
        if not isinstance(result, dict) or not isinstance(result.get("text", ""), str):
            raise ServiceError("ElevenLabs returned an invalid transcript.")
        return result.get("text", "").strip()

    def synthesize(self, text, voice_id=None):
        if not text.strip():
            raise ServiceError("Text is required.")
        voice = voice_id or self.config["ELEVENLABS_VOICE_ID"]
        if not voice.isascii() or not voice.isalnum():
            raise ServiceError("Invalid ElevenLabs voice identifier.")
        return self._request(
            "ElevenLabs", "ELEVENLABS_API_KEY", f"https://api.elevenlabs.io/v1/text-to-speech/{voice}",
            params={"output_format": "mp3_44100_128"},
            headers={"Content-Type": "application/json", "Accept": "audio/mpeg"},
            json={"text": text, "model_id": self.config["ELEVENLABS_TTS_MODEL"]}, timeout=60,
        )

    def extract_document(self, file, filename="upload.jpg", content_type="image/jpeg", language="eng"):
        if not 0 < len(file) <= 1024 * 1024:
            raise ServiceError("Choose a non-empty document no larger than 1 MB.")
        data = {"language": language, "OCREngine": self.config["OCRSPACE_ENGINE"],
                "isOverlayRequired": "false", "scale": "true", "detectOrientation": "true"}
        if content_type == "application/pdf" or filename.lower().endswith(".pdf"):
            data["filetype"] = "PDF"
        result = self._request(
            "OCR.space", "OCRSPACE_API_KEY", "https://api.ocr.space/parse/image",
            json_response=True, data=data,
            files={"file": (PurePath(filename).name, file, content_type)}, timeout=120,
        )
        if not isinstance(result, dict) or result.get("IsErroredOnProcessing"):
            raise ServiceError("OCR.space could not process the document. Check format and language.")
        pages = result.get("ParsedResults") or []
        if not isinstance(pages, list) or any(
            not isinstance(page, dict) or not isinstance(page.get("ParsedText", ""), str)
            for page in pages
        ):
            raise ServiceError("OCR.space returned an invalid document response.")
        return {"text": "\n".join(page.get("ParsedText", "") for page in pages).strip(),
                "pages": len(pages)}
