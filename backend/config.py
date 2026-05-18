import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
    MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
    MYSQL_USER = os.getenv("MYSQL_USER", "root")
    MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "root")
    MYSQL_DB = os.getenv("MYSQL_DB", "restaurant")

    SECRET_KEY = os.getenv("SECRET_KEY", "dev-secret-change-me")

    # Where the customer page is served. The QR for table 5 encodes
    # CUSTOMER_URL_BASE + "5". For testing on a phone, replace localhost
    # with your computer's LAN IP (e.g. http://192.168.1.10:5500/customer/?table=).
    CUSTOMER_URL_BASE = os.getenv(
        "CUSTOMER_URL_BASE", "http://localhost:5500/customer/?table="
    )
