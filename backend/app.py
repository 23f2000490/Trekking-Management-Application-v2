import os
from flask import Flask, jsonify, render_template
from flask_security import Security
from config import Config
from extensions import db
from datastore import user_datastore

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def create_app():
    # Vue frontend lives in ../frontend ; Jinja2 is used ONLY for the entry page (index.html)
    app = Flask(
        __name__,
        template_folder=os.path.join(ROOT, "frontend"),
        static_folder=os.path.join(ROOT, "frontend", "static"),
        static_url_path="/static",
    )
    app.config.from_object(Config)
    db.init_app(app)
    security = Security(app, user_datastore)

    # JSON responses for auth failures (instead of redirects/HTML)
    @security.unauthn_handler
    def unauthenticated(mechanisms, headers=None):
        return jsonify(message="Please log in to continue"), 401

    @security.unauthz_handler
    def unauthorized(func_name=None, params=None):
        return jsonify(message="You do not have permission to access this"), 403

    from routes.auth import auth_bp
    from routes.admin import admin_bp
    from routes.staff import staff_bp
    from routes.user import user_bp
    for bp in (auth_bp, admin_bp, staff_bp, user_bp):
        app.register_blueprint(bp)

    @app.route("/")
    def index():
        return render_template("index.html")

    return app


app = create_app()

if __name__ == "__main__":
    app.run(debug=True)