# Phase 2 baseline

The inner SahayaAI directory contains the application and its working Python 3.11 environment. A second environment exists in the parent. No Git metadata was detected. Flask imported successfully and served the original Phase 1 homepage with HTTP 200 before changes.

The active endpoints were GET /, GET /static/<path>, POST /detect, POST /ocr and GET /live-ocr, plus Flask's HEAD and OPTIONS handling. Phase 1 verified 27 pages, local YOLO and Tesseract, browser-local classrooms, materials, reading, tasks and preferences. Physical camera capture timed out and COM8 was unavailable. The Phase 1 report records the complete page hierarchy and evidence. Captions, translation and tutor processing remain pending.

The original server eagerly loaded the bundled model, used a shared scratch image, and configured loopback port 5000, a Windows Tesseract path and English language, ESP32 HTTP capture/preview with a ten-second capture timeout, and serial COM8 at 115200. Speech and document OCR use ElevenLabs and OCR.space in a separate prototype with separate HTTP contracts. No cloud requests were made for this baseline.

The rollback ZIP and relocation manifest preserve the original source snapshot and identify relocated originals. Both virtual environments stay in place.
