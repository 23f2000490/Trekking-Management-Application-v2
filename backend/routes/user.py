from flask import Blueprint, jsonify
from flask_security import auth_required, roles_required, current_user

user_bp = Blueprint("user", __name__, url_prefix="/api/trekker")


@user_bp.route("/dashboard", methods=["GET"])
@auth_required("token")
@roles_required("trekker")
def dashboard():
    # placeholder - real data is added in a later milestone
    return jsonify(message=f"Welcome {current_user.name}, this is the trekker dashboard")