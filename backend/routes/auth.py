import bcrypt
from flask import Blueprint, jsonify, request

from services import mysql_client
from services.auth import make_token

auth_bp = Blueprint("auth", __name__)


@auth_bp.post("/login")
def login():
    data = request.get_json(force=True)
    username = data.get("username", "")
    password = data.get("password", "").encode("utf-8")

    rows = mysql_client.query(
        "SELECT id, username, password_hash, role FROM users WHERE username = %s",
        (username,),
    )
    if not rows:
        return jsonify({"error": "invalid credentials"}), 401

    user = rows[0]
    if not bcrypt.checkpw(password, user["password_hash"].encode("utf-8")):
        return jsonify({"error": "invalid credentials"}), 401

    token = make_token(user["id"], user["username"], user["role"])
    return jsonify({
        "token": token,
        "user_id": user["id"],
        "username": user["username"],
        "role": user["role"],
    })
