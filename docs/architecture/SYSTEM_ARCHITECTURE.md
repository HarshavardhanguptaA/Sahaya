# System architecture

The local browser loads the Phase 1 HTML and native JavaScript from Flask. Hash routes and browser storage remain in place. The app is a single process with no build step or database.

```text
server.py
  backend/app.py              Factory and Flask registration
  backend/config.py           Environment, paths and defaults
  backend/vision_routes.py    Multipart validation and HTTP responses
  backend/vision_service.py   Decode, inference and optional display delivery
    ai_engine/vision.py       YOLO and Tesseract
    hardware/manager.py       Device coordination and bounded diagnostics
      hardware/adapters.py    ESP32 HTTP, Arduino serial and optional UNO Q Bridge
```

`ai_engine/model_registry.py` reports model configuration and observed initialization state. Cloud availability remains unknown until an explicit call. `ai_engine/cloud.py` offers reusable synchronous ElevenLabs and OCR.space clients. The main Flask app never calls these clients. The original prototype HTTP contracts stay in their standalone application.

The app decodes upload bytes in memory, ignores filenames for storage and enforces the request limit before processing. Model initialization and inference are serialized per detector. Separate Flask app instances can have separate models. OCR protects pytesseract's process-wide executable selection during an invocation. Serial operations use a separate lock. The app writes no generated uploads or transcripts to disk.

For a later AI service, add a service adapter and registry description, inject it at the factory boundary, and test it independently before routing requests to it. Choose an explicit UI action before any cloud transfer. Keep optional device calls separate from inference.
