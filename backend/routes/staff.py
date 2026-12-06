from flask import Blueprint, jsonify
from flask_security import auth_required, roles_required, current_user

staff_bp = Blueprint("staff", __name__, url_prefix="/api/staff")


@staff_bp.route("/dashboard", methods=["GET"])
@auth_required("token")
@roles_required("staff")
def dashboard():
    # placeholder - real data is added in a later milestone
    return jsonify(message=f"Welcome {current_user.name}, this is the staff dashboard")