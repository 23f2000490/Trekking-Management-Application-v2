import os

BASE_DIR = os.path.abspath(os.path.dirname(__file__))
os.makedirs(os.path.join(BASE_DIR, "instance"), exist_ok=True)


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-secret-change-me")
    SQLALCHEMY_DATABASE_URI = "sqlite:///" + os.path.join(BASE_DIR, "instance", "trekking.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # ---- Flask-Security-Too (token based, API only) ----
    SECURITY_PASSWORD_SALT = os.environ.get("SECURITY_PASSWORD_SALT", "dev-salt-change-me")
    SECURITY_TOKEN_AUTHENTICATION_HEADER = "Authentication-Token"
    SECURITY_PASSWORD_HASH = "pbkdf2_sha512" 
    SECURITY_URL_PREFIX = "/security"          # moves built-in Flask-Security pages away from our /api
    SECURITY_TOKEN_MAX_AGE = 86400             # token valid for 24 hours  # avoids extra argon2 dependency
    SECURITY_REGISTERABLE = False              # we write our own /api/register (trekkers only)
    SECURITY_SEND_REGISTER_EMAIL = False
    SECURITY_TRACKABLE = False
    WTF_CSRF_ENABLED = False                   # token auth from Vue, no cookie forms
    SECURITY_CSRF_IGNORE_UNAUTH_ENDPOINTS = True
    SECURITY_UNAUTHORIZED_VIEW = None          # return 401/403 JSON instead of redirects

    # Admin credentials used by create_admin.py
    ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@trekapp.com")
    ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "admin123")