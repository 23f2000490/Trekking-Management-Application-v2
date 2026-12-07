from flask_security import auth_required, roles_required
from models import Booking

TREK_STATUSES = ["Pending", "Approved", "Open", "Closed", "Started", "Completed"]
DIFFICULTIES = ["Easy", "Moderate", "Hard"]


def admin_required(fn):
    """Token login + admin role, in one decorator."""
    return auth_required("token")(roles_required("admin")(fn))


def occupied_slots(trek_id):
    """Slots taken by bookings that are still active (Booked or Completed)."""
    return Booking.query.filter(
        Booking.trek_id == trek_id, Booking.status.in_(["Booked", "Completed"])
    ).count()


def trek_json(t):
    staff = t.assigned_staff
    return {
        "id": t.id, "name": t.name, "location": t.location,
        "difficulty": t.difficulty, "duration": t.duration,
        "description": t.description, "instructions": t.instructions,
        "price": t.price, "total_slots": t.total_slots,
        "available_slots": t.available_slots, "status": t.status,
        "start_date": t.start_date.isoformat(), "end_date": t.end_date.isoformat(),
        "assigned_staff_id": t.assigned_staff_id,
        "assigned_staff_name": staff.user.name if staff else None,
        "booked_count": occupied_slots(t.id),
    }


def account_status(user):
    if user.is_blacklisted:
        return "Blacklisted"
    return "Active" if user.active else "Deactivated"