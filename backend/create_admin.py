"""Creates all tables, the 3 roles and the single Admin. Safe to run repeatedly.
Run:  python create_admin.py
"""
from flask_security import hash_password
from app import app, user_datastore
from extensions import db
from config import Config

ROLES = {
    "admin": "Superuser - manages the whole system",
    "staff": "Trek staff - manages assigned treks",
    "trekker": "Normal user - books treks",
}

with app.app_context():
    db.create_all()

    for name, desc in ROLES.items():
        user_datastore.find_or_create_role(name=name, description=desc)
    db.session.commit()

    if user_datastore.find_role("admin").users.count() == 0:
        user_datastore.create_user(
            name="Admin",
            email=Config.ADMIN_EMAIL,
            password=hash_password(Config.ADMIN_PASSWORD),
            roles=["admin"],
            active=True,
        )
        db.session.commit()
        print("Admin created:", Config.ADMIN_EMAIL)
    else:
        print("Admin already exists - skipped.")