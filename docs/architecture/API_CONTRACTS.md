# API contracts

| Method and path | Request | Success | Failure | Consumer and dependencies |
| --- | --- | --- | --- | --- |
| GET / | None | Phase 1 HTML | Flask file error | Browser entry point |
| GET /static/<filename> | Asset path | CSS, JS, SVG or local photo | 404 | Public and both workspaces |
| POST /detect | Multipart `image` with filename | `{"detections":[{"object":"label","confidence":51.53}]}` | 400 missing, empty filename or invalid image. 413 over limit. 500 model or service error | VisionAssist, bundled YOLO26n |
| POST /ocr | Multipart `image` with filename | JSON `text`, `oled_sent`, `message` | 400 missing, empty filename or invalid image. 413 over limit. 500 OCR failure | VisionAssist, local Tesseract, optional OLED |
| GET /live-ocr | None | Same fields as upload OCR | 500 camera or OCR unavailable | VisionAssist, ESP32, Tesseract, optional OLED |
| OPTIONS /live-ocr | None | Allow list. `X-Sahaya-Camera-Stream` when configured | No stream header when disabled | Workspace camera preview configuration |
| OPTIONS /detect | None | Flask Allow list | Client shows unavailable if probe fails | Workspace reachability check |

HEAD behavior is retained for GET routes. JSON errors use `{"error":"message"}`. A failed serial write leaves text and success status intact. Empty inference has a successful response. Invalid or corrupt image input now returns a descriptive 400 rather than relying on the old inference exception. Success fields and route paths are unchanged.

## Standalone archived cloud prototype

The source under `archive/old_prototypes/backend/backend` and the complete original project ZIP retain these independent contracts. They are not registered on the primary server.

| Method and path | Request | Response |
| --- | --- | --- |
| GET / | None | Configured prototype frontend, or 404 if absent |
| POST /api/transcribe | Multipart `audio` | JSON `text` |
| POST /api/speak | JSON `text` | `audio/mpeg` |
| POST /api/ocr | Multipart `file` and optional `language` | JSON `text`, `pages` |
| POST /api/led | JSON `on` | JSON `led` |
| GET /api/status | None | JSON `led`, `sensor` |
| GET /api/health | None | JSON `ok`, `on_board` |

The archived cloud routes retain their original missing-input 400 and provider-error 502 behavior. The new reusable clients return typed, sanitized errors and preserve Scribe V1, the configured ElevenLabs voice and multilingual synthesis model, and OCR.space engine and document response fields. The archive contains historical code and should be run separately in its own environment.
