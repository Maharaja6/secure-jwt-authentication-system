
"""MySQL-compatible database connection helpers."""

from contextlib import contextmanager
from pathlib import Path
from typing import Iterator

import mysql.connector
from mysql.connector import MySQLConnection

from config import settings


def get_connection() -> MySQLConnection:
    host = settings.db_host
    is_local = host in ("localhost", "127.0.0.1")

    connection_options = {
        "host": host,
        "port": settings.db_port,
        "user": settings.db_user,
        "password": settings.db_password,
        "database": settings.db_name,
        "connection_timeout": 10,
        "autocommit": False,
        "charset": "utf8mb4",
        "use_unicode": True,
    }

    # Require verified TLS for remote production databases.
    if not is_local:
        if not settings.db_ssl_ca:
            raise RuntimeError(
                "Production database requires DB_SSL_CA in .env."
            )

        ca_path = Path(settings.db_ssl_ca).expanduser()

        # Resolve relative paths from the backend directory.
        if not ca_path.is_absolute():
            ca_path = Path(__file__).resolve().parent / ca_path

        if not ca_path.is_file():
            raise RuntimeError(
                f"SSL certificate not found: {ca_path}"
            )

        connection_options.update({
            "ssl_ca": str(ca_path),
            "ssl_verify_cert": True,
            "ssl_verify_identity": True,
        })

    return mysql.connector.connect(**connection_options)


@contextmanager
def database_cursor(
    *, dictionary: bool = False
) -> Iterator[tuple[MySQLConnection, object]]:

    connection = get_connection()
    cursor = None

    try:
        cursor = connection.cursor(dictionary=dictionary)
        yield connection, cursor
        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        try:
            if cursor is not None:
                cursor.close()
        finally:
            connection.close()


def create_tables() -> None:
    with database_cursor() as (_, cursor):
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INT AUTO_INCREMENT PRIMARY KEY,
                username VARCHAR(30) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB
              DEFAULT CHARSET=utf8mb4
              COLLATE=utf8mb4_unicode_ci
        """)
