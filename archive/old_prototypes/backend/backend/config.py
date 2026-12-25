"""Central place for settings. Everything else imports from here."""
import os
from dotenv import load_dotenv

load_dotenv()

ELEVENLABS_API_KEY = os.getenv("ELEVENLABS_API_KEY", "")
ELEVENLABS_VOICE_ID = os.getenv("ELEVENLABS_VOICE_ID", "JBFqnCBsd6RMkjVDRZzb")
ELEVENLABS_TTS_MODEL = os.getenv("ELEVENLABS_TTS_MODEL", "eleven_multilingual_v2")
ELEVENLABS_STT_MODEL = os.getenv("ELEVENLABS_STT_MODEL", "scribe_v1")

OCRSPACE_API_KEY = os.getenv("OCRSPACE_API_KEY", "")
OCRSPACE_ENGINE = os.getenv("OCRSPACE_ENGINE", "2")

PORT = int(os.getenv("PORT", "5000"))
