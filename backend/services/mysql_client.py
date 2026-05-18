import mysql.connector
from mysql.connector import pooling

from config import Config

_pool = None


def get_pool():
    global _pool
    if _pool is None:
        _pool = pooling.MySQLConnectionPool(
            pool_name="restaurant_pool",
            pool_size=5,
            host=Config.MYSQL_HOST,
            port=Config.MYSQL_PORT,
            user=Config.MYSQL_USER,
            password=Config.MYSQL_PASSWORD,
            database=Config.MYSQL_DB,
            charset="utf8mb4",
        )
    return _pool


def query(sql, params=None, fetch=True):
    """Run a SELECT and return list of dicts."""
    conn = get_pool().get_connection()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(sql, params or ())
        if fetch:
            return cursor.fetchall()
        return None
    finally:
        cursor.close()
        conn.close()


def execute(sql, params=None):
    """Run an INSERT/UPDATE/DELETE; return lastrowid."""
    conn = get_pool().get_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(sql, params or ())
        conn.commit()
        return cursor.lastrowid
    finally:
        cursor.close()
        conn.close()


def execute_many(sql, params_list):
    conn = get_pool().get_connection()
    try:
        cursor = conn.cursor()
        cursor.executemany(sql, params_list)
        conn.commit()
        return cursor.rowcount
    finally:
        cursor.close()
        conn.close()
