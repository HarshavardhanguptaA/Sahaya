"""Adapters for the existing ESP32, USB serial OLED and optional UNO Q Bridge."""
import time
from threading import Lock
from urllib.request import Request, urlopen

from backend.errors import ServiceError


class ESP32Camera:
    def __init__(self, capture_url, stream_url, timeout, max_bytes):
        self.capture_url = capture_url
        self.stream_url = stream_url
        self.timeout = timeout
        self.max_bytes = max_bytes

    def capture(self):
        if not self.capture_url:
            raise ServiceError("Camera capture is not configured.")
        try:
            request = Request(self.capture_url, headers={"Cache-Control": "no-cache"})
            with urlopen(request, timeout=self.timeout) as response:
                data = response.read(self.max_bytes + 1)
        except OSError:
            raise ServiceError("Camera unavailable or timed out. Check power and local Wi-Fi.") from None
        if len(data) > self.max_bytes:
            raise ServiceError("Camera image exceeds the configured size limit.")
        return data


class ArduinoOLED:
    def __init__(self, port, baud):
        self.port = port
        self.baud = baud
        self.connection = None
        self.lock = Lock()

    def write_text(self, text):
        if not self.port:
            raise ServiceError("OLED serial port is not configured.")
        import serial
        with self.lock:
            try:
                if self.connection is None or not self.connection.is_open:
                    self.connection = serial.Serial(self.port, self.baud, timeout=2, write_timeout=2)
                    time.sleep(2)
                line = " ".join(text.split())[:500] + "\n"
                self.connection.write(line.encode("utf-8"))
                self.connection.flush()
            except (OSError, ValueError):
                self._close()
                raise ServiceError("OLED serial write unavailable. Check the Arduino and serial port.") from None

    def _close(self):
        if self.connection is not None:
            try:
                self.connection.close()
            except OSError:
                pass
            finally:
                self.connection = None

    def disconnect(self):
        with self.lock:
            self._close()


class UnoQBridge:
    """Optional on-board LED and sensor adapter. Instantiate only on a real UNO Q."""
    def __init__(self, bridge):
        self.bridge = bridge
        self.sensor = None
        self.led = None
        bridge.provide("sensor", self._on_sensor)

    def _on_sensor(self, value):
        self.sensor = value

    def set_led(self, on):
        self.bridge.call("set_led", bool(on))
        self.led = bool(on)
        return self.led

    def get_status(self):
        return {"led": self.led, "sensor": self.sensor}
