import logging
from collections import deque
from datetime import datetime, timezone
from threading import Lock

from backend.errors import ServiceError
from .interfaces import Camera, Display

log = logging.getLogger(__name__)


class HardwareManager:
    def __init__(self, camera: Camera, display: Display):
        self.camera = camera
        self.display = display
        self.events = deque(maxlen=30)
        self.lock = Lock()

    def _record(self, device, ok, detail):
        with self.lock:
            self.events.append(dict(device=device, ok=ok, detail=detail,
                                    time=datetime.now(timezone.utc).isoformat()))
        log.log(logging.INFO if ok else logging.WARNING, "%s: %s", device, detail)

    def capture_image(self):
        try:
            data = self.camera.capture()
        except ServiceError as exc:
            self._record("camera", False, str(exc))
            raise
        self._record("camera", True, "Capture received")
        return data

    def display_text(self, text):
        if not text.strip():
            return False
        try:
            self.display.write_text(text)
        except ServiceError as exc:
            self._record("oled", False, str(exc))
            return False
        self._record("oled", True, "Text sent to serial interface")
        return True

    def diagnostics(self):
        with self.lock:
            return [event.copy() for event in self.events]

    def disconnect(self):
        self.display.disconnect()
