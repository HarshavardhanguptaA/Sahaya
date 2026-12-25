# Device configuration

Copy `.env.example` to `.env` in the application root. Existing process environment values take precedence. Use one `KEY=value` per line, with optional surrounding quotes and whole-line comments. Paths relative to the project root are supported for the YOLO weights. Device credentials are never part of stream metadata.

| Variable | Behavior |
| --- | --- |
| APP_HOST, APP_PORT, APP_DEBUG | Loopback, 5000 and false by default |
| YOLO_MODEL_PATH | Bundled weights relative to application root by default |
| TESSERACT_CMD, TESSERACT_LANG | Executable override or discovery on PATH, with a Windows installation fallback. English by default |
| ESP32_CAMERA_URL, ESP32_STREAM_URL | Existing capture and preview URLs. Set an empty value to disable either. Update both when the camera address changes |
| CAMERA_TIMEOUT_SECONDS | 10-second server capture timeout by default |
| ARDUINO_PORT, ARDUINO_BAUD_RATE | COM8 on Windows, unconfigured by default elsewhere. 115200 baud. Set a Linux device path such as /dev/ttyACM0 when appropriate |
| MAX_UPLOAD_BYTES, LOG_LEVEL | Default 20 MiB request limit and INFO logging |
| ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, ELEVENLABS_STT_MODEL, ELEVENLABS_TTS_MODEL, OCRSPACE_API_KEY, OCRSPACE_ENGINE | Optional provider settings for explicit future callers of preserved cloud clients |

The preview address is sent only on a workspace configuration request to the existing camera resource. The public site does not request it, and the server does not send serial settings, credentials or the capture URL to browsers. The preview URL itself is visible to local clients that use the resource. The app is designed for loopback operation. Changing the bind address can expose workspace and camera operations beyond the host. Linux edge deployment still needs platform-specific validation.
