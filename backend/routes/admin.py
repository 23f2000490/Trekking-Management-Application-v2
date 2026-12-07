import re
from datetime import date
from flask import Blueprint, jsonify, request
from sqlalchemy import func, or_
from extensions import db
from datastore import user_datastore
from flask_security import hash_password
from models import User, Role, StaffProfile, Trek, Booking
from routes.helpers import (admin_required, trek_json, occupied_slots, account_status,
                            TREK_STATUSES, DIFFICULTIES)

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def bad(msg, code=400):
    return jsonify(message=msg), code


def like_filter(q, *columns, id_column=None):
    """Search by name (partial, case-insensitive) or by exact ID."""
    conds = [c.ilike(f"%{q}%") for c in columns]
    if q.isdigit() and id_column is not None:
        conds.append(id_column == int(q))
    return or_(*conds)


# ---------------------------------------------------------------- dashboard
@admin_bp.route("/dashboard", methods=["GET"])
@admin_required
def dashboard():
    trekker = Role.query.filter_by(name="trekker").first()
    staff = Role.query.filter_by(name="staff").first()
    return jsonify(
        total_treks=Trek.query.count(),
        total_users=trekker.users.count(),
        total_staff=staff.users.count(),
        total_bookings=Booking.query.count(),
    )


# ---------------------------------------------------------------- treks
def parse_trek(data, partial=False):
    """Validate trek fields. Returns (clean_dict, error_message)."""
    clean = {}
    for f in ("name", "location"):
        if f in data or not partial:
            v = (data.get(f) or "").strip()
            if len(v) < 2:
                return None, f"{f.capitalize()} is required (min 2 characters)"
            clean[f] = v
    if "difficulty" in data or not partial:
        if data.get("difficulty") not in DIFFICULTIES:
            return None, "Difficulty must be Easy, Moderate or Hard"
        clean["difficulty"] = data["difficulty"]
    for f, label in (("duration", "Duration"), ("total_slots", "Total slots")):
        if f in data or not partial:
            try:
                v = int(data.get(f))
            except (TypeError, ValueError):
                return None, f"{label} must be a whole number"
            if v < 1:
                return None, f"{label} must be at least 1"
            clean[f] = v
    if "price" in data or not partial:
        try:
            v = float(data.get("price") or 0)
        except (TypeError, ValueError):
            return None, "Price must be a number"
        if v < 0:
            return None, "Price cannot be negative"
        clean["price"] = v
    for f in ("start_date", "end_date"):
        if f in data or not partial:
            try:
                clean[f] = date.fromisoformat(str(data.get(f)))
            except ValueError:
                return None, f"{f.replace('_', ' ').capitalize()} must be a valid date (YYYY-MM-DD)"
    if "status" in data:
        if data["status"] not in TREK_STATUSES:
            return None, "Invalid status"
        clean["status"] = data["status"]
    for f in ("description", "instructions"):
        if f in data:
            clean[f] = (data.get(f) or "").strip() or None
    return clean, None


@admin_bp.route("/treks", methods=["GET"])
@admin_required
def list_treks():
    q = (request.args.get("q") or "").strip()
    status = request.args.get("status")
    query = Trek.query
    if q:
        query = query.filter(like_filter(q, Trek.name, Trek.location, id_column=Trek.id))
    if status:
        query = query.filter(Trek.status == status)
    return jsonify(treks=[trek_json(t) for t in query.order_by(Trek.start_date.desc()).all()])


@admin_bp.route("/treks", methods=["POST"])
@admin_required
def create_trek():
    clean, err = parse_trek(request.get_json(silent=True) or {})
    if err:
        return bad(err)
    if clean["end_date"] < clean["start_date"]:
        return bad("End date cannot be before start date")
    clean.setdefault("status", "Approved")
    trek = Trek(available_slots=clean["total_slots"], **clean)
    db.session.add(trek)
    db.session.commit()
    return jsonify(message="Trek created", trek=trek_json(trek)), 201


@admin_bp.route("/treks/<int:trek_id>", methods=["PUT"])
@admin_required
def update_trek(trek_id):
    trek = db.session.get(Trek, trek_id)
    if not trek:
        return bad("Trek not found", 404)
    clean, err = parse_trek(request.get_json(silent=True) or {}, partial=True)
    if err:
        return bad(err)
    start = clean.get("start_date", trek.start_date)
    end = clean.get("end_date", trek.end_date)
    if end < start:
        return bad("End date cannot be before start date")
    if "total_slots" in clean:
        taken = occupied_slots(trek.id)
        if clean["total_slots"] < taken:
            return bad(f"{taken} slots are already booked; total slots cannot be lower")
        trek.available_slots = clean["total_slots"] - taken
    for k, v in clean.items():
        setattr(trek, k, v)
    db.session.commit()
    return jsonify(message="Trek updated", trek=trek_json(trek))


@admin_bp.route("/treks/<int:trek_id>", methods=["DELETE"])
@admin_required
def delete_trek(trek_id):
    trek = db.session.get(Trek, trek_id)
    if not trek:
        return bad("Trek not found", 404)
    if Booking.query.filter_by(trek_id=trek.id).count() > 0:
        # keep trekking history intact: close it instead of deleting
        return bad("This trek has bookings, so it cannot be deleted. Set its status to Closed instead.", 409)
    db.session.delete(trek)
    db.session.commit()
    return jsonify(message="Trek deleted")


@admin_bp.route("/treks/<int:trek_id>/assign", methods=["POST"])
@admin_required
def assign_staff(trek_id):
    trek = db.session.get(Trek, trek_id)
    if not trek:
        return bad("Trek not found", 404)
    staff_id = (request.get_json(silent=True) or {}).get("staff_id")
    if staff_id in (None, ""):                      # unassign
        trek.assigned_staff_id = None
        db.session.commit()
        return jsonify(message="Staff unassigned", trek=trek_json(trek))
    profile = db.session.get(StaffProfile, staff_id)
    if not profile:
        return bad("Staff not found", 404)
    if profile.status != "Active":
        return bad(f"Cannot assign a {profile.status.lower()} staff member")
    trek.assigned_staff_id = profile.id
    db.session.commit()
    return jsonify(message="Staff assigned", trek=trek_json(trek))


# ---------------------------------------------------------------- staff
def staff_json(p):
    u = p.user
    return {
        "id": p.id, "user_id": u.id, "name": u.name, "email": u.email,
        "contact": u.contact, "experience_years": p.experience_years,
        "specialization": p.specialization, "status": p.status,
        "assigned_treks": [{"id": t.id, "name": t.name} for t in p.treks],
    }


@admin_bp.route("/staff", methods=["GET"])
@admin_required
def list_staff():
    q = (request.args.get("q") or "").strip()
    query = StaffProfile.query.join(User, StaffProfile.user_id == User.id)
    if q:
        query = query.filter(like_filter(q, User.name, User.email, id_column=StaffProfile.id))
    return jsonify(staff=[staff_json(p) for p in query.order_by(StaffProfile.id).all()])


@admin_bp.route("/staff", methods=["POST"])
@admin_required
def create_staff():
    d = request.get_json(silent=True) or {}
    name = (d.get("name") or "").strip()
    email = (d.get("email") or "").strip().lower()
    contact = (d.get("contact") or "").strip()
    password = d.get("password") or ""
    try:
        exp = int(d.get("experience_years") or 0)
    except (TypeError, ValueError):
        return bad("Experience must be a whole number")
    if len(name) < 2:
        return bad("Name must be at least 2 characters")
    if not EMAIL_RE.match(email):
        return bad("Enter a valid email address")
    if contact and not re.fullmatch(r"\d{10}", contact):
        return bad("Contact must be a 10 digit number")
    if len(password) < 6:
        return bad("Password must be at least 6 characters")
    if exp < 0:
        return bad("Experience cannot be negative")
    if user_datastore.find_user(email=email):
        return bad("Email already registered", 409)

    user = user_datastore.create_user(
        name=name, email=email, contact=contact or None,
        password=hash_password(password), roles=["staff"], active=True)
    db.session.flush()
    profile = StaffProfile(user_id=user.id, experience_years=exp,
                           specialization=(d.get("specialization") or "").strip() or None)
    db.session.add(profile)
    db.session.commit()
    return jsonify(message="Staff created", staff=staff_json(profile)), 201


@admin_bp.route("/staff/<int:staff_id>", methods=["PUT"])
@admin_required
def update_staff(staff_id):
    p = db.session.get(StaffProfile, staff_id)
    if not p:
        return bad("Staff not found", 404)
    d = request.get_json(silent=True) or {}
    if "name" in d:
        name = (d["name"] or "").strip()
        if len(name) < 2:
            return bad("Name must be at least 2 characters")
        p.user.name = name
    if "contact" in d:
        contact = (d["contact"] or "").strip()
        if contact and not re.fullmatch(r"\d{10}", contact):
            return bad("Contact must be a 10 digit number")
        p.user.contact = contact or None
    if "experience_years" in d:
        try:
            exp = int(d["experience_years"] or 0)
        except (TypeError, ValueError):
            return bad("Experience must be a whole number")
        if exp < 0:
            return bad("Experience cannot be negative")
        p.experience_years = exp
    if "specialization" in d:
        p.specialization = (d["specialization"] or "").strip() or None
    db.session.commit()
    return jsonify(message="Staff updated", staff=staff_json(p))


# ---------------------------------------------------------------- users
def trekker_json(u):
    return {
        "id": u.id, "name": u.name, "email": u.email, "contact": u.contact,
        "status": account_status(u),
        "total_bookings": len(u.bookings),
        "joined": u.created_at.date().isoformat() if u.created_at else None,
    }


@admin_bp.route("/users", methods=["GET"])
@admin_required
def list_users():
    q = (request.args.get("q") or "").strip()
    query = User.query.filter(User.roles.any(Role.name == "trekker"))
    if q:
        query = query.filter(like_filter(q, User.name, User.email, id_column=User.id))
    return jsonify(users=[trekker_json(u) for u in query.order_by(User.id).all()])


@admin_bp.route("/users/<int:user_id>/status", methods=["POST"])
@admin_required
def set_user_status(user_id):
    """Works for trekkers AND staff: action = activate | deactivate | blacklist"""
    user = db.session.get(User, user_id)
    if not user or user.role_name == "admin":
        return bad("User not found", 404)
    action = (request.get_json(silent=True) or {}).get("action")
    if action == "activate":
        user.active, user.is_blacklisted, staff_status = True, False, "Active"
    elif action == "deactivate":
        user.active, user.is_blacklisted, staff_status = False, False, "Inactive"
    elif action == "blacklist":
        user.active, user.is_blacklisted, staff_status = False, True, "Blacklisted"
    else:
        return bad("Action must be activate, deactivate or blacklist")
    if user.staff_profile:
        user.staff_profile.status = staff_status
    db.session.commit()
    return jsonify(message=f"Account is now {account_status(user).lower()}", status=account_status(user))


# ---------------------------------------------------------------- bookings + reports
@admin_bp.route("/bookings", methods=["GET"])
@admin_required
def list_bookings():
    q = (request.args.get("q") or "").strip()
    status = request.args.get("status")
    query = (Booking.query.join(User, Booking.user_id == User.id)
             .join(Trek, Booking.trek_id == Trek.id))
    if q:
        query = query.filter(like_filter(q, User.name, Trek.name, id_column=Booking.id))
    if status:
        query = query.filter(Booking.status == status)
    rows = query.order_by(Booking.booking_date.desc()).all()
    return jsonify(bookings=[{
        "id": b.id, "user_id": b.user_id, "user_name": b.user.name,
        "trek_id": b.trek_id, "trek_name": b.trek.name, "location": b.trek.location,
        "booking_date": b.booking_date.isoformat() if b.booking_date else None,
        "start_date": b.trek.start_date.isoformat(), "end_date": b.trek.end_date.isoformat(),
        "status": b.status, "payment_status": b.payment_status,
    } for b in rows])


@admin_bp.route("/reports", methods=["GET"])
@admin_required
def reports():
    popular = (db.session.query(Trek.id, Trek.name, func.count(Booking.id))
               .join(Booking, Booking.trek_id == Trek.id)
               .filter(Booking.status.in_(["Booked", "Completed"]))
               .group_by(Trek.id).order_by(func.count(Booking.id).desc()).limit(5).all())
    return jsonify(
        popular_treks=[{"id": i, "name": n, "bookings": c} for i, n, c in popular],
        bookings_by_status=dict(db.session.query(Booking.status, func.count()).group_by(Booking.status).all()),
        treks_by_status=dict(db.session.query(Trek.status, func.count()).group_by(Trek.status).all()),
        treks_by_difficulty=dict(db.session.query(Trek.difficulty, func.count()).group_by(Trek.difficulty).all()),
    )