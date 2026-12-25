"""HTTP endpoints. The website calls these. Routes only glue services together."""
import io
from flask import Blueprint, request, jsonify, send_file
from backend.services import (elevenlabs_stt_service, elevenlabs_tts_service,
                              ocrspace_service, board_service)

api = Blueprint("api", __name__, url_prefix="/api")


@api.post("/transcribe")
def transcribe():
    f = request.files.get("audio")
    if not f:
        return jsonify(error="no audio uploaded"), 400
    try:
        text = elevenlabs_stt_service.transcribe(
            f.read(), f.filename or "audio.webm", f.mimetype or "audio/webm")
        return jsonify(text=text)
    except Exception as e:
        return jsonify(error=str(e)), 502


@api.post("/speak")
def speak():
    text = (request.get_json(silent=True) or {}).get("text", "").strip()
    if not text:
        return jsonify(error="text required"), 400
    try:
        audio = elevenlabs_tts_service.synthesize(text)
        return send_file(io.BytesIO(audio), mimetype="audio/mpeg")
    except Exception as e:
        return jsonify(error=str(e)), 502


@api.post("/ocr")
def ocr():
    f = request.files.get("file")
    if not f:
        return jsonify(error="no file uploaded"), 400
    language = request.form.get("language", "eng")
    try:
        result = ocrspace_service.extract(
            f.read(), f.filename or "upload.jpg",
            f.mimetype or "image/jpeg", language)
        return jsonify(result)
    except Exception as e:
        return jsonify(error=str(e)), 502


@api.post("/led")
def led():
    on = bool((request.get_json(silent=True) or {}).get("on"))
    return jsonify(led=board_service.set_led(on))


@api.get("/status")
def status():
    return jsonify(board_service.get_state())


@api.get("/health")
def health():
    return jsonify(ok=True, on_board=board_service.ON_BOARD)
