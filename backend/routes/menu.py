from flask import Blueprint, jsonify

from services import mysql_client

menu_bp = Blueprint("menu", __name__)


@menu_bp.get("/menu")
def get_menu():
    rows = mysql_client.query(
        """
        SELECT m.id, m.name, m.price, m.image_url, m.is_available,
               c.id AS category_id, c.name AS category_name, c.display_order
        FROM menu_items m
        JOIN categories c ON m.category_id = c.id
        WHERE m.is_available = TRUE
        ORDER BY c.display_order, m.name
        """
    )
    for r in rows:
        r["price"] = float(r["price"])
    return jsonify(rows)


@menu_bp.get("/menu/<category>")
def get_menu_by_category(category):
    rows = mysql_client.query(
        """
        SELECT m.id, m.name, m.price, m.image_url, m.is_available,
               c.name AS category_name
        FROM menu_items m
        JOIN categories c ON m.category_id = c.id
        WHERE c.name = %s AND m.is_available = TRUE
        ORDER BY m.name
        """,
        (category,),
    )
    for r in rows:
        r["price"] = float(r["price"])
    return jsonify(rows)
