from flask import Flask, jsonify
from flask_cors import CORS

from config import Config
from routes.menu import menu_bp
from routes.orders import orders_bp
from routes.admin import admin_bp
from routes.auth import auth_bp


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    CORS(app)

    app.register_blueprint(menu_bp)
    app.register_blueprint(orders_bp)
    app.register_blueprint(admin_bp, url_prefix="/admin")
    app.register_blueprint(auth_bp, url_prefix="/auth")

    @app.get("/")
    def health():
        return jsonify({"status": "ok", "service": "restaurant-qr-backend"})

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(host="0.0.0.0", port=5000, debug=True)
