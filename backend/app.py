import atexit
import logging

from flask import Flask, send_from_directory
from flask_cors import CORS

from ai_engine.model_registry import describe_services
from ai_engine.vision import LocalOCR, ObjectDetection
from hardware.adapters import ArduinoOLED, ESP32Camera
from hardware.manager import HardwareManager
from .config import ROOT, settings
from .vision_routes import vision_routes
from .vision_service import VisionService


def create_app(overrides=None, *, detector=None, ocr=None, hardware=None):
    app = Flask(__name__, static_folder=str(ROOT / "static"))
    app.config.update(settings())
    app.config.update(overrides or {})
    config = app.config
    logging.basicConfig(level=config["LOG_LEVEL"], format="%(levelname)s %(name)s %(message)s")
    CORS(app)
    if detector is None:
        detector = ObjectDetection(config["YOLO_MODEL_PATH"])
    if ocr is None:
        ocr = LocalOCR(config["TESSERACT_CMD"], config["TESSERACT_LANG"])
    if hardware is None:
        camera = ESP32Camera(config["ESP32_CAMERA_URL"], config["ESP32_STREAM_URL"],
                             config["CAMERA_TIMEOUT_SECONDS"], config["MAX_CONTENT_LENGTH"])
        hardware = HardwareManager(camera, ArduinoOLED(config["ARDUINO_PORT"], config["ARDUINO_BAUD_RATE"]))
        atexit.register(hardware.disconnect)
    app.extensions["sahaya_hardware"] = hardware
    app.extensions["sahaya_ai_registry"] = lambda: describe_services(config, detector)
    app.register_blueprint(vision_routes(VisionService(detector, ocr, hardware), hardware.camera.stream_url))

    @app.get("/")
    def home():
        return send_from_directory(ROOT, "index.html")

    app.logger.info("Sahaya application initialized; vision services load on demand")
    return app
