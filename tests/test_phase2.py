import hashlib
import io
import os
import unittest
import zipfile
from pathlib import Path
from unittest.mock import Mock, patch

from PIL import Image, ImageDraw, ImageFont
import requests

from ai_engine.cloud import CloudServices
from backend.app import create_app
from backend.config import ROOT, settings
from backend.errors import ServiceError
from hardware.adapters import ArduinoOLED, ESP32Camera, UnoQBridge
from hardware.manager import HardwareManager


def image_bytes(text=""):
    image = Image.new("RGB", (640, 150), "white")
    if text:
        font = ImageFont.truetype("arial.ttf" if os.name == "nt" else "DejaVuSans.ttf", 42)
        ImageDraw.Draw(image).text((25, 30), text, font=font, fill="black")
    output = io.BytesIO()
    image.save(output, format="PNG")
    return output.getvalue()


class APITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = create_app({"TESTING": True, "ARDUINO_PORT": "", "ESP32_CAMERA_URL": ""})
        cls.client = cls.app.test_client()

    def post(self, route, data, name="lesson.png"):
        return self.client.post(route, data={"image": (io.BytesIO(data), name)})

    def test_routes_assets_and_errors(self):
        self.assertEqual({str(r) for r in self.app.url_map.iter_rules()},
                         {"/", "/static/<path:filename>", "/detect", "/ocr", "/live-ocr"})
        for path in ["/", "/static/app.js", "/static/design.css", "/static/classroom-prototype.jpeg"]:
            with self.client.get(path) as response:
                self.assertEqual(response.status_code, 200)
        for route in ["/ocr", "/detect"]:
            self.assertEqual(self.client.post(route).json, {"error": "Image file missing"})
            self.assertEqual(self.post(route, b"123", "").json, {"error": "No image selected"})
            self.assertEqual(self.post(route, b"123").status_code, 400)
        self.assertEqual(self.client.get("/live-ocr").status_code, 500)
        self.assertIn("GET", self.client.options("/live-ocr").headers["Allow"])

    def test_missing_model_and_limit(self):
        app = create_app({"YOLO_MODEL_PATH": ROOT / "missing.pt", "MAX_CONTENT_LENGTH": 4096})
        client = app.test_client()
        with client.get("/") as homepage:
            self.assertEqual(homepage.status_code, 200)
        result = client.post("/detect", data={"image": (io.BytesIO(image_bytes()), "../unsafe.png")})
        self.assertEqual(result.status_code, 500)
        self.assertIn("missing", result.json["error"])
        response = client.post("/ocr", data={"image": (io.BytesIO(b"x" * 5000), "large.jpg")})
        self.assertEqual(response.status_code, 413)
        self.assertIn("error", response.json)

    def test_real_inference(self):
        response = self.post("/detect", (ROOT / "images/bottle.jpg").read_bytes(), "bottle.jpg")
        self.assertEqual(response.status_code, 200, response.json)
        detections = response.json["detections"]
        self.assertTrue(detections)
        self.assertEqual(set(detections[0]), {"object", "confidence"})
        self.assertTrue(0 <= detections[0]["confidence"] <= 100)
        print("Real YOLO:", detections)
        detector = self.app.extensions["sahaya_ai_registry"]()["detection"]
        self.assertTrue(detector["initialized"])

    def test_real_tesseract(self):
        if not self.app.extensions["sahaya_ai_registry"]()["ocr"]["available"]:
            self.skipTest("Tesseract executable unavailable")
        response = self.post("/ocr", image_bytes("Classroom learning"))
        self.assertEqual(response.json, {"text": "Classroom learning", "oled_sent": False,
                                         "message": "Text recognized successfully."})
        self.assertEqual(self.post("/ocr", image_bytes()).json["text"], "")

    def test_live_contract_with_mock_adapters(self):
        camera = Mock(stream_url="http://127.0.0.1:8800/stream")
        camera.capture.return_value = image_bytes()
        display = Mock()
        ocr = Mock()
        ocr.extract.return_value = "Camera lesson"
        manager = HardwareManager(camera, display)
        client = create_app(ocr=ocr, hardware=manager).test_client()
        self.assertEqual(client.options("/live-ocr").headers["X-Sahaya-Camera-Stream"], camera.stream_url)
        self.assertEqual(client.get("/live-ocr").json["text"], "Camera lesson")
        display.write_text.assert_called_once_with("Camera lesson")
        self.assertEqual([e["ok"] for e in manager.diagnostics()], [True, True])
        display.write_text.side_effect = ServiceError("Serial disconnected")
        self.assertFalse(client.get("/live-ocr").json["oled_sent"])


class HardwareTests(unittest.TestCase):
    def test_camera_timeout_and_serial_failure(self):
        camera = ESP32Camera("http://127.0.0.1/capture", "", 1, 1024)
        display = ArduinoOLED("TEST", 115200)
        manager = HardwareManager(camera, display)
        with patch("hardware.adapters.urlopen", side_effect=TimeoutError):
            with self.assertRaisesRegex(ServiceError, "timed out"):
                manager.capture_image()
        with patch("serial.Serial", side_effect=OSError):
            self.assertFalse(manager.display_text("Lesson"))
        self.assertEqual([event["ok"] for event in manager.diagnostics()], [False, False])

    def test_serial_and_uno_protocol(self):
        display = ArduinoOLED("TEST", 115200)
        with patch("serial.Serial") as serial, patch("hardware.adapters.time.sleep"):
            display.write_text("a   b\nc")
            serial.assert_called_once_with("TEST", 115200, timeout=2, write_timeout=2)
            serial.return_value.write.assert_called_once_with(b"a b c\n")
            display.disconnect()
            serial.return_value.close.assert_called_once()
        bridge = Mock()
        uno = UnoQBridge(bridge)
        bridge.provide.call_args.args[1](37)
        self.assertTrue(uno.set_led(True))
        bridge.call.assert_called_once_with("set_led", True)
        self.assertEqual(uno.get_status(), {"led": True, "sensor": 37})


class CloudTests(unittest.TestCase):
    def test_mocked_providers_and_redacted_errors(self):
        config = settings()
        config.update(ELEVENLABS_API_KEY="mock", OCRSPACE_API_KEY="mock")
        post = Mock()
        cloud = CloudServices(config, post)
        post.return_value = Mock(status_code=200, content=b"mp3")
        post.return_value.json.return_value = {"text": "Lesson"}
        self.assertEqual(cloud.transcribe(b"audio"), "Lesson")
        self.assertEqual(post.call_args.kwargs["data"]["model_id"], config["ELEVENLABS_STT_MODEL"])
        self.assertEqual(cloud.synthesize("Lesson"), b"mp3")
        self.assertEqual(post.call_args.kwargs["params"]["output_format"], "mp3_44100_128")
        post.return_value.json.return_value = {"ParsedResults": [{"ParsedText": "Note"}]}
        self.assertEqual(cloud.extract_document(b"pdf", "file.pdf"), {"text": "Note", "pages": 1})
        self.assertEqual(post.call_args.kwargs["data"]["filetype"], "PDF")
        post.side_effect = requests.Timeout("private provider details")
        with self.assertRaisesRegex(ServiceError, r"^ElevenLabs is unavailable"):
            cloud.transcribe(b"audio")
        config["ELEVENLABS_API_KEY"] = ""
        post.reset_mock()
        with self.assertRaisesRegex(ServiceError, "credentials"):
            cloud.synthesize("Lesson")
        post.assert_not_called()


class IntegrityTests(unittest.TestCase):
    def test_originals_and_relocation_hashes(self):
        manifest = (ROOT / "docs/FILE_RELOCATION_MANIFEST.md").read_text(encoding="utf-8")
        moved = {}
        backup = ROOT / "archive/phase1-rollback.zip"
        local_categories = {"hardware_photos", "presentations", "reference_images",
                            "test_audio", "test_images", "unrelated"}
        for line in manifest.splitlines():
            if line.startswith("| "):
                cells = [item.strip() for item in line.strip("|").split("|")]
                if len(cells) == 6 and cells[1].startswith("archive/"):
                    original, target, *_, digest = cells
                    moved[original] = target
                    path = ROOT / target
                    parts = Path(target).parts
                    local_only = "__pycache__" in parts or parts[1] in local_categories
                    if backup.is_file() or not local_only:
                        self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), digest)
        self.assertEqual(len(moved), 34)
        weights = (ROOT / "yolo26n.pt").read_bytes()
        self.assertEqual(hashlib.sha256(weights).hexdigest(),
                         "9b09cc8bf347f0fc8a5f7657480587f25db09b34bf33b0652110fb03a8ad4fef")
        if backup.is_file():
            with zipfile.ZipFile(backup) as archive:
                for name in archive.namelist():
                    self.assertTrue((ROOT / moved.get(name, name)).is_file(), name)
                self.assertEqual(archive.read("yolo26n.pt"), weights)
        with zipfile.ZipFile(ROOT / moved["images/uno-voice.zip"]) as archive:
            self.assertEqual(archive.read("uno-voice/sketch/sketch.ino"),
                             (ROOT / "hardware/firmware/uno_q/sketch.ino").read_bytes())


if __name__ == "__main__":
    unittest.main()
