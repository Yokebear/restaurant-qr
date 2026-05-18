"""
Token auth: JWT signed with SECRET_KEY.

Login issues a token containing user_id, username, and role. Protected
endpoints decorate their view with @require_auth() (any logged-in user)
or @require_auth(role="admin"). The decorator reads Authorization:
Bearer <token>, verifies it, and exposes the claims as flask.g.user.
"""
from datetime import datetime, timedelta, timezone
from functools import wraps

import jwt
from flask import g, jsonify, request

from config import Config

TOKEN_TTL_HOURS = 12


def make_token(user_id: int, username: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "username": username,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(hours=TOKEN_TTL_HOURS),
    }
    return jwt.encode(payload, Config.SECRET_KEY, algorithm="HS256")


def decode_token(token: str) -> dict:
    return jwt.decode(token, Config.SECRET_KEY, algorithms=["HS256"])


def require_auth(role: str | None = None):
    """Use as @require_auth() or @require_auth(role='admin')."""
    def decorator(view):
        @wraps(view)
        def wrapper(*args, **kwargs):
            header = request.headers.get("Authorization", "")
            if not header.startswith("Bearer "):
                return jsonify({"error": "missing or malformed Authorization header"}), 401

            token = header[len("Bearer "):]
            try:
                claims = decode_token(token)
            except jwt.ExpiredSignatureError:
                return jsonify({"error": "token expired"}), 401
            except jwt.InvalidTokenError:
                return jsonify({"error": "invalid token"}), 401

            if role and claims.get("role") != role:
                return jsonify({"error": f"requires role={role}"}), 403

            g.user = claims
            return view(*args, **kwargs)
        return wrapper
    return decorator
