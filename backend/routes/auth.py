import re
from flask import Blueprint, request, jsonify
from flask_security import auth_required, current_user, verify_password, hash_password
from extensions import db
from datastore import user_datastore

auth_bp = Blueprint("auth", __name__, url_prefix="/api")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def user_json(user):
    return {"id": user.id, "name": user.name, "email": user.email, "role": user.role_name}


@auth_bp.route("/register", methods=["POST"])
def register():
    """Only Trekkers can self-register. Staff are created by Admin; Admin is pre-created."""
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    contact = (data.get("contact") or "").strip()
    password = data.get("password") or ""

    if len(name) < 2:
        return jsonify(message="Name must be at least 2 characters"), 400
    if not EMAIL_RE.match(email):
        return jsonify(message="Enter a valid email address"), 400
    if contact and not re.fullmatch(r"\d{10}", contact):
        return jsonify(message="Contact must be a 10 digit number"), 400
    if len(password) < 6:
        return jsonify(message="Password must be at least 6 characters"), 400
    if user_datastore.find_user(email=email):
        return jsonify(message="Email already registered"), 409

    # role is always 'trekker' - any role sent by the client is ignored
    user_datastore.create_user(
        name=name, email=email, contact=contact or None,
        password=hash_password(password), roles=["trekker"], active=True,
    )
    db.session.commit()
    return jsonify(message="Registration successful. Please log in."), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""
    if not email or not password:
        return jsonify(message="Email and password are required"), 400

    user = user_datastore.find_user(email=email)
    if not user or not verify_password(password, user.password):
        return jsonify(message="Invalid email or password"), 401
    if user.is_blacklisted:
        return jsonify(message="Your account has been blacklisted. Contact the Admin."), 403
    if not user.active:
        return jsonify(message="Your account is deactivated. Contact the Admin."), 403

    return jsonify(token=user.get_auth_token(), user=user_json(user))


@auth_bp.route("/me", methods=["GET"])
@auth_required("token")
def me():
    return jsonify(user=user_json(current_user))


@auth_bp.route("/logout", methods=["POST"])
@auth_required("token")
def logout():
    # changing fs_uniquifier invalidates the token on the server side
    user_datastore.set_uniquifier(current_user)
    db.session.commit()
    return jsonify(message="Logged out")