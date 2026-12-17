"""Small MySQL connectivity check. Run after setting backend environment variables."""
import database

with database.database_cursor() as (_, cursor):
    cursor.execute("SELECT COUNT(*) FROM users")
    print(f"MySQL connection successful. Registered users: {cursor.fetchone()[0]}")
