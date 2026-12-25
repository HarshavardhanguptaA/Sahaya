import io
import logging
from pathlib import Path
from threading import Lock

from PIL import Image, ImageOps, UnidentifiedImageError

from backend.errors import ImageError, ServiceError

log = logging.getLogger(__name__)
# Keep Pillow's normal decoder. Ultralytics patches Image.open at import and
# can attempt to install an optional codec when Pillow rejects malformed data.
_open_image = Image.open


def decode_image(data):
    try:
        with _open_image(io.BytesIO(data)) as source:
            return ImageOps.exif_transpose(source).convert("RGB")
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError):
        raise ImageError("Invalid or unsupported image.") from None


class ObjectDetection:
    def __init__(self, path):
        self.path = Path(path)
        self.model = None
        self.error = None
        self.lock = Lock()

    def detect(self, image):
        with self.lock:
            if self.model is None:
                if not self.path.is_file():
                    self.error = "YOLO model weights are missing."
                    raise ServiceError(self.error)
                if self.error and self.error != "YOLO model weights are missing.":
                    raise ServiceError(self.error)
                try:
                    from ultralytics import YOLO
                    self.model = YOLO(str(self.path), task="detect")
                    self.error = None
                    log.info("YOLO model initialized")
                except Exception as exc:
                    log.error("YOLO initialization failed (%s)", type(exc).__name__)
                    self.error = "YOLO could not initialize. Check the local weights and installation."
                    raise ServiceError(self.error) from None
            results = self.model(image, verbose=False)
            return [
                {"object": result.names[int(box.cls[0])],
                 "confidence": round(float(box.conf[0]) * 100, 2)}
                for result in results for box in result.boxes
            ]


_tesseract_lock = Lock()


class LocalOCR:
    def __init__(self, executable, language):
        self.executable = executable
        self.language = language

    def extract(self, image):
        if not self.executable:
            raise ServiceError("Tesseract is unavailable. Install it or set TESSERACT_CMD.")
        import pytesseract
        with _tesseract_lock:
            previous = pytesseract.pytesseract.tesseract_cmd
            try:
                pytesseract.pytesseract.tesseract_cmd = self.executable
                return pytesseract.image_to_string(image, lang=self.language).strip()
            except pytesseract.TesseractNotFoundError:
                raise ServiceError("Tesseract executable was not found.") from None
            except pytesseract.TesseractError:
                raise ServiceError("Tesseract could not read the image. Check the configured language data.") from None
            finally:
                pytesseract.pytesseract.tesseract_cmd = previous
