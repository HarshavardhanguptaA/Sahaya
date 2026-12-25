"""Entry point. Run from the project root:  python -m backend.main"""
import os
from flask import Flask, send_from_directory
from backend import config
from backend.routes.api import api

FRONTEND_DIR = os.path.join(os.path.dirname(__file__), "..", "frontend")

def create_app() -> Flask:
    app = Flask(__name__, static_folder=None)
    app.register_blueprint(api)

    @app.get("/")
    def index():  # serves the website once we build the frontend
        return send_from_directory(FRONTEND_DIR, "index.html")

    return app

if __name__ == "__main__":
    create_app().run(host="0.0.0.0", port=config.PORT, threaded=True)
