from ai_engine.vision import decode_image
from .errors import ImageError, ServiceError


class VisionService:
    def __init__(self, detector, ocr, hardware):
        self.detector = detector
        self.ocr_engine = ocr
        self.hardware = hardware

    def detect(self, data):
        return {"detections": self.detector.detect(decode_image(data))}

    def ocr(self, data=None):
        camera = data is None
        try:
            image = decode_image(self.hardware.capture_image() if camera else data)
        except ImageError:
            if camera:
                raise ServiceError("Camera returned an invalid image.") from None
            raise
        text = self.ocr_engine.extract(image)
        return {
            "text": text,
            "oled_sent": self.hardware.display_text(text),
            "message": ("Text recognized successfully." if text else
                        "No text found in the current camera image." if camera else
                        "No text found in the image."),
        }
