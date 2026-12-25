from pathlib import Path
from shutil import which


def describe_services(config, detector):
    """Report configuration and initialization evidence without loading models or calling providers."""
    return {
        "detection": dict(provider="YOLO26n", execution="local", requires=["YOLO_MODEL_PATH"],
                          available=detector.path.is_file() and not detector.error,
                          initialized=detector.model is not None, error=detector.error),
        "ocr": dict(provider="Tesseract", execution="local",
                    requires=["TESSERACT_CMD or PATH", "TESSERACT_LANG trained data"],
                    available=bool(config["TESSERACT_CMD"] and (
                        which(config["TESSERACT_CMD"]) or Path(config["TESSERACT_CMD"]).is_file())),
                    error=None),
        **{
            name: dict(provider=provider, model=config[model], execution="cloud",
                       requires=[key], configured=bool(config[key]),
                       available=None, error=None)
            for name, provider, key, model in [
                ("transcription", "ElevenLabs", "ELEVENLABS_API_KEY", "ELEVENLABS_STT_MODEL"),
                ("speech", "ElevenLabs", "ELEVENLABS_API_KEY", "ELEVENLABS_TTS_MODEL"),
                ("document_ocr", "OCR.space", "OCRSPACE_API_KEY", "OCRSPACE_ENGINE"),
            ]
        },
    }
