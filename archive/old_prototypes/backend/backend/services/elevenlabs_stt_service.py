"""TOOL 1: ElevenLabs Scribe (speech to text).

Self-test:  python -m backend.services.elevenlabs_stt_service path/to/audio.wav
"""
import sys
import requests
from backend import config

API_URL = "https://api.elevenlabs.io/v1/speech-to-text"


def transcribe(audio_bytes: bytes, filename: str = "audio.webm",
               mimetype: str = "audio/webm") -> str:
    """Send audio bytes to ElevenLabs Scribe and return the transcript text."""
    if not config.ELEVENLABS_API_KEY:
        raise RuntimeError("ELEVENLABS_API_KEY is not set in .env")
    resp = requests.post(
        API_URL,
        headers={"xi-api-key": config.ELEVENLABS_API_KEY},
        data={"model_id": config.ELEVENLABS_STT_MODEL},
        files={"file": (filename, audio_bytes, mimetype)},
        timeout=120,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"ElevenLabs STT error {resp.status_code}: {resp.text}")
    return resp.json().get("text", "").strip()


if __name__ == "__main__":
    path = sys.argv[1]
    with open(path, "rb") as f:
        print(transcribe(f.read(), filename=path.replace("\\", "/").split("/")[-1],
                         mimetype="audio/wav"))
