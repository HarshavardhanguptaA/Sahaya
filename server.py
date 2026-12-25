"""Launch the Sahaya local Flask application."""
from backend.app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(
        host=app.config["APP_HOST"],
        port=app.config["APP_PORT"],
        debug=app.config["APP_DEBUG"],
        use_reloader=False,
    )
