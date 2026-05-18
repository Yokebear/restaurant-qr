from datetime import datetime

from flask import Blueprint, jsonify, request

from services import mysql_client
from services.auth import require_auth

orders_bp = Blueprint("orders", __name__)


@orders_bp.post("/order")
def create_order():
    data = request.get_json(force=True)
    table_id = data["table_id"]
    items = data["items"]  # [{menu_item_id, quantity, notes}]

    item_ids = [i["menu_item_id"] for i in items]
    placeholders = ",".join(["%s"] * len(item_ids))
    prices = mysql_client.query(
        f"SELECT id, price FROM menu_items WHERE id IN ({placeholders})",
        tuple(item_ids),
    )
    price_map = {r["id"]: float(r["price"]) for r in prices}

    total = sum(price_map[i["menu_item_id"]] * i["quantity"] for i in items)

    order_id = mysql_client.execute(
        "INSERT INTO orders (table_id, status, total_price) VALUES (%s, 'pending', %s)",
        (table_id, total),
    )

    mysql_client.execute_many(
        "INSERT INTO order_items (order_id, menu_item_id, quantity, notes) VALUES (%s, %s, %s, %s)",
        [(order_id, i["menu_item_id"], i["quantity"], i.get("notes", "")) for i in items],
    )

    return jsonify({"order_id": order_id, "total_price": total, "status": "pending"}), 201


@orders_bp.get("/order/<int:table_id>")
def get_order_for_table(table_id):
    order = mysql_client.query(
        """
        SELECT o.id, o.status, o.total_price, o.created_at,
               t.table_number
        FROM orders o
        JOIN tables t ON o.table_id = t.id
        WHERE o.table_id = %s AND o.status NOT IN ('paid', 'cancelled')
        ORDER BY o.created_at DESC
        LIMIT 1
        """,
        (table_id,),
    )
    if not order:
        return jsonify({"order": None})

    order = order[0]
    items = mysql_client.query(
        """
        SELECT oi.id, oi.quantity, oi.notes,
               m.name, m.price
        FROM order_items oi
        JOIN menu_items m ON oi.menu_item_id = m.id
        WHERE oi.order_id = %s
        """,
        (order["id"],),
    )
    for i in items:
        i["price"] = float(i["price"])
    order["total_price"] = float(order["total_price"])
    order["items"] = items
    return jsonify({"order": order})


@orders_bp.put("/order/<int:order_id>/status")
@require_auth()
def update_order_status(order_id):
    data = request.get_json(force=True)
    new_status = data["status"]
    allowed = {"pending", "cooking", "served", "paid", "cancelled"}
    if new_status not in allowed:
        return jsonify({"error": f"status must be one of {sorted(allowed)}"}), 400

    if new_status in ("paid", "cancelled"):
        mysql_client.execute(
            "UPDATE orders SET status = %s, completed_at = NOW() WHERE id = %s",
            (new_status, order_id),
        )
    else:
        mysql_client.execute(
            "UPDATE orders SET status = %s WHERE id = %s",
            (new_status, order_id),
        )

    return jsonify({"order_id": order_id, "status": new_status})
