import base64
import io

import pandas as pd
import qrcode
from flask import Blueprint, jsonify, request

from config import Config
from services import mysql_client
from services.auth import require_auth

admin_bp = Blueprint("admin", __name__)


def _qr_data_url(text: str) -> str:
    img = qrcode.make(text)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


@admin_bp.get("/orders")
@require_auth()
def list_orders():
    rows = mysql_client.query(
        """
        SELECT o.id, o.status, o.total_price, o.created_at, o.completed_at,
               t.table_number
        FROM orders o
        JOIN tables t ON o.table_id = t.id
        ORDER BY o.created_at DESC
        LIMIT 200
        """
    )
    for r in rows:
        r["total_price"] = float(r["total_price"])
        r["created_at"] = r["created_at"].isoformat() if r["created_at"] else None
        r["completed_at"] = r["completed_at"].isoformat() if r["completed_at"] else None
    return jsonify(rows)


@admin_bp.get("/menu")
@require_auth(role="admin")
def list_menu_items():
    """All menu items (including unavailable) — admin-only view."""
    rows = mysql_client.query(
        """
        SELECT m.id, m.name, m.price, m.image_url, m.is_available,
               c.id AS category_id, c.name AS category_name
        FROM menu_items m
        JOIN categories c ON m.category_id = c.id
        ORDER BY c.display_order, m.name
        """
    )
    for r in rows:
        r["price"] = float(r["price"])
        r["is_available"] = bool(r["is_available"])
    return jsonify(rows)


@admin_bp.get("/categories")
@require_auth(role="admin")
def list_categories():
    rows = mysql_client.query(
        "SELECT id, name, display_order FROM categories ORDER BY display_order, name"
    )
    return jsonify(rows)


@admin_bp.post("/menu")
@require_auth(role="admin")
def create_menu_item():
    d = request.get_json(force=True)
    new_id = mysql_client.execute(
        """
        INSERT INTO menu_items (name, price, category_id, image_url, is_available)
        VALUES (%s, %s, %s, %s, %s)
        """,
        (d["name"], d["price"], d["category_id"], d.get("image_url"), d.get("is_available", True)),
    )
    return jsonify({"id": new_id}), 201


@admin_bp.put("/menu/<int:item_id>")
@require_auth(role="admin")
def update_menu_item(item_id):
    d = request.get_json(force=True)
    mysql_client.execute(
        """
        UPDATE menu_items
        SET name = %s, price = %s, category_id = %s,
            image_url = %s, is_available = %s
        WHERE id = %s
        """,
        (d["name"], d["price"], d["category_id"], d.get("image_url"),
         d.get("is_available", True), item_id),
    )
    return jsonify({"id": item_id})


@admin_bp.delete("/menu/<int:item_id>")
@require_auth(role="admin")
def delete_menu_item(item_id):
    mysql_client.execute("DELETE FROM menu_items WHERE id = %s", (item_id,))
    return jsonify({"deleted": item_id})


@admin_bp.get("/tables")
@require_auth(role="admin")
def list_tables():
    rows = mysql_client.query(
        "SELECT id, table_number, seats, qr_code FROM tables ORDER BY table_number"
    )
    return jsonify(rows)


@admin_bp.get("/tables/<int:table_id>/qr")
@require_auth(role="admin")
def table_qr(table_id):
    """Return a QR code PNG (as data URL) encoding the customer page URL.

    Optional ?base=URL query param overrides CUSTOMER_URL_BASE — handy when
    testing on a phone via the dev machine's LAN IP.
    """
    rows = mysql_client.query(
        "SELECT id, table_number FROM tables WHERE id = %s", (table_id,)
    )
    if not rows:
        return jsonify({"error": "table not found"}), 404

    base = request.args.get("base") or Config.CUSTOMER_URL_BASE
    url = f"{base}{table_id}"

    # Persist the URL so the admin can see at a glance what the QR encodes.
    mysql_client.execute("UPDATE tables SET qr_code = %s WHERE id = %s", (url, table_id))

    return jsonify({
        "table_id": table_id,
        "table_number": rows[0]["table_number"],
        "url": url,
        "data_url": _qr_data_url(url),
    })


@admin_bp.get("/analytics")
@require_auth(role="admin")
def analytics():
    """Sales analytics computed with Pandas (Week 2 content)."""
    rows = mysql_client.query(
        """
        SELECT o.id AS order_id, o.created_at, o.total_price, o.status,
               m.name AS item_name, m.price AS item_price,
               oi.quantity, c.name AS category_name
        FROM orders o
        JOIN order_items oi ON oi.order_id = o.id
        JOIN menu_items m ON oi.menu_item_id = m.id
        JOIN categories c ON m.category_id = c.id
        WHERE o.status = 'paid'
        """
    )
    if not rows:
        return jsonify({"total_revenue": 0, "orders_count": 0,
                        "top_items": [], "by_category": []})

    df = pd.DataFrame(rows)
    df["item_price"] = df["item_price"].astype(float)
    df["line_total"] = df["item_price"] * df["quantity"]

    top_items = (
        df.groupby("item_name")["quantity"].sum()
          .sort_values(ascending=False).head(5)
          .reset_index().to_dict(orient="records")
    )
    by_category = (
        df.groupby("category_name")["line_total"].sum()
          .reset_index().to_dict(orient="records")
    )
    return jsonify({
        "total_revenue": float(df.drop_duplicates("order_id")["total_price"].astype(float).sum()),
        "orders_count": int(df["order_id"].nunique()),
        "top_items": top_items,
        "by_category": by_category,
    })
