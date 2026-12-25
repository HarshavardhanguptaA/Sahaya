# Phase 2 implementation

The existing Flask launcher now delegates to a factory with a vision blueprint, service orchestration, configuration and sanitized errors. The Phase 1 public pages, student and teacher flows, native JavaScript and browser storage remain in place. The teacher device page now provides a Hardware Control Center. The main app retains real local YOLO and Tesseract with optional camera and OLED delivery. Standalone cloud routes and firmware remain available as the original artifacts.

## Repository organization

- `server.py`, `index.html`, `static/` and `yolo26n.pt` remain the active paths. `main.py` and its `images/bottle.jpg` fixture remain runnable.
- `backend/` adds the Flask factory, environment configuration, vision blueprint, error types and vision orchestration.
- `ai_engine/` adds independent local inference, a registry and reusable ElevenLabs and OCR.space clients.
- `hardware/` adds camera and display protocols, hardware adapters, the manager and the preserved UNO Q sketch.
- `archive/` contains the categorized legacy and reference files, original ZIPs and the rollback snapshot. **34 files relocated** with matching SHA-256 checks, including bundled files inside the extracted legacy prototype. No original files were deleted. Modified application files retain their original versions in the rollback ZIP.
- `tests/` adds Python tests and extends the existing Puppeteer regression suite. `static/app.js`, `static/services.js` and `static/vision.js` are the frontend integration changes.
- `.env.example`, `.gitignore`, the updated dependency list and this documentation support local setup. Both existing virtual environments are in their original locations.

## Evidence and operation

- [Baseline assessment](BASELINE.md) and [relocation manifest](FILE_RELOCATION_MANIFEST.md)
- [System architecture](architecture/SYSTEM_ARCHITECTURE.md) and [API contracts](architecture/API_CONTRACTS.md)
- [Hardware integration](hardware/HARDWARE_INTEGRATION.md) and [configuration](hardware/DEVICE_CONFIGURATION.md)
- [Test report](TEST_REPORT.md) and [Windows launch commands](../README.md)

## Phase 3 readiness

The registry and adapters allow new services to be added independently. Before introducing new offline models, validate actual capture, display and audio on the classroom kit, check latency and memory on the target edge hardware, and establish permissions and data handling for classroom recordings and cross-device sessions. Physical hardware, real external providers, audible playback and assistive-technology testing remain open. No Phase 3 models or provider changes were made.
