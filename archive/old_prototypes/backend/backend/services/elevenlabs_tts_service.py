"""TOOL 2: ElevenLabs (text to speech).

Self-test:  python -m backend.services.elevenlabs_tts_service "Hello from the UNO Q"
Writes test.mp3 in the current folder.
"""
import sys
import requests
from backend import config

API_URL = "https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"


def synthesize(text: str, voice_id: str | None = None) -> bytes:
    """Convert text to MP3 audio bytes."""
    if not config.ELEVENLABS_API_KEY:
        raise RuntimeError("ELEVENLABS_API_KEY is not set in .env")
    resp = requests.post(
        API_URL.format(voice_id=voice_id or config.ELEVENLABS_VOICE_ID),
        params={"output_format": "mp3_44100_128"},
        headers={
            "xi-api-key": config.ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
        json={"text": text, "model_id": config.ELEVENLABS_TTS_MODEL},
        timeout=60,
    )
    if resp.status_code != 200:
        raise RuntimeError(f"ElevenLabs TTS error {resp.status_code}: {resp.text}")
    return resp.content


if __name__ == "__main__":
    audio = synthesize(" ".join(sys.argv[1:]) or "Hello from the UNO Q")
    with open("test.mp3", "wb") as f:
        f.write(audio)
    print("Saved test.mp3")
