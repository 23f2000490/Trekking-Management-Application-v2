from datetime import datetime
from flask_security import UserMixin, RoleMixin
from extensions import db

# Unified user model: one `users` table, roles via the many-to-many table below.
roles_users = db.Table(
    "roles_users",
    db.Column("user_id", db.Integer, db.ForeignKey("users.id"), primary_key=True),
    db.Column("role_id", db.Integer, db.ForeignKey("roles.id"), primary_key=True),
)


class Role(db.Model, RoleMixin):
    __tablename__ = "roles"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(30), unique=True, nullable=False)   # admin / staff / trekker
    description = db.Column(db.String(255))


class User(db.Model, UserMixin):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(255), nullable=False)
    contact = db.Column(db.String(20))
    address = db.Column(db.String(255))
    active = db.Column(db.Boolean, default=True)           # False = deactivated (cannot log in)
    is_blacklisted = db.Column(db.Boolean, default=False)  # permanent block
    fs_uniquifier = db.Column(db.String(64), unique=True, nullable=False)  # required by Flask-Security
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    roles = db.relationship("Role", secondary=roles_users,
                            backref=db.backref("users", lazy="dynamic"))
    staff_profile = db.relationship("StaffProfile", backref="user", uselist=False)
    bookings = db.relationship("Booking", backref="user", lazy=True)

    @property
    def role_name(self):
        return self.roles[0].name if self.roles else None


class StaffProfile(db.Model):
    __tablename__ = "staff_profiles"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), unique=True, nullable=False)
    experience_years = db.Column(db.Integer, default=0)
    specialization = db.Column(db.String(100))
    status = db.Column(db.String(20), default="Active")    # Active / Inactive / Blacklisted

    treks = db.relationship("Trek", backref="assigned_staff", lazy=True)


class Trek(db.Model):
    __tablename__ = "treks"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    location = db.Column(db.String(100), nullable=False)
    difficulty = db.Column(db.String(20), nullable=False)  # Easy / Moderate / Hard
    duration = db.Column(db.Integer, nullable=False)       # days
    description = db.Column(db.Text)
    instructions = db.Column(db.Text)                      # used in reminder emails
    price = db.Column(db.Float, default=0.0)
    total_slots = db.Column(db.Integer, nullable=False)
    available_slots = db.Column(db.Integer, nullable=False)
    assigned_staff_id = db.Column(db.Integer, db.ForeignKey("staff_profiles.id"), nullable=True)
    # Pending / Approved / Open / Closed / Started / Completed
    status = db.Column(db.String(20), default="Pending")
    start_date = db.Column(db.Date, nullable=False)
    end_date = db.Column(db.Date, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    bookings = db.relationship("Booking", backref="trek", lazy=True)


class Booking(db.Model):
    __tablename__ = "bookings"
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    trek_id = db.Column(db.Integer, db.ForeignKey("treks.id"), nullable=False)
    booking_date = db.Column(db.DateTime, default=datetime.utcnow)
    status = db.Column(db.String(20), default="Booked")          # Booked / Cancelled / Completed
    payment_status = db.Column(db.String(20), default="Pending") # Pending / Paid (simulated)
    cancelled_at = db.Column(db.DateTime, nullable=True)