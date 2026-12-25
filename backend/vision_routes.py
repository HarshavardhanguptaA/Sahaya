import logging

from flask import Blueprint, jsonify, make_response, request
from werkzeug.exceptions import RequestEntityTooLarge

from .errors import ImageError, ServiceError

log = logging.getLogger(__name__)


def vision_routes(vision, stream_url):
    api = Blueprint("vision", __name__)

    def process(operation, *args):
        try:
            return jsonify(operation(*args))
        except ImageError as exc:
            return jsonify(error=str(exc)), 400
        except ServiceError as exc:
            log.warning("%s: %s", request.path, exc)
            return jsonify(error=str(exc)), 500
        except Exception as exc:
            log.error("%s failed (%s)", request.path, type(exc).__name__)
            return jsonify(error="Local vision processing failed."), 500

    def upload(operation):
        if "image" not in request.files:
            return jsonify(error="Image file missing"), 400
        image = request.files["image"]
        if not image.filename:
            return jsonify(error="No image selected"), 400
        return process(operation, image.read())

    @api.errorhandler(RequestEntityTooLarge)
    def too_large(_error):
        return jsonify(error="Image exceeds the configured upload size limit."), 413

    @api.post("/detect")
    def detect():
        return upload(vision.detect)

    @api.post("/ocr")
    def ocr():
        return upload(vision.ocr)

    @api.route("/live-ocr", methods=["GET", "OPTIONS"])
    def live_ocr():
        if request.method == "OPTIONS":
            response = make_response()
            response.headers["Allow"] = "GET, HEAD, OPTIONS"
            response.headers["Cache-Control"] = "no-store"
            if stream_url:
                response.headers["X-Sahaya-Camera-Stream"] = stream_url
            return response
        return process(vision.ocr)

    return api
