
"""Application settings loaded from environment variables."""

from dataclasses import dataclass
import os
from pathlib import Path
from dotenv import load_dotenv

# Always load the .env file from the backend directory.
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(dotenv_path=BASE_DIR / ".env")


def _bool_env(name: str, default: bool = False) -> bool:
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    app_name: str = os.getenv("APP_NAME", "SecureAuth")
    secret_key: str = os.getenv("JWT_SECRET_KEY", "")
    jwt_algorithm: str = "HS256"
    jwt_issuer: str = os.getenv("JWT_ISSUER", "secureauth-api")
    jwt_audience: str = os.getenv("JWT_AUDIENCE", "secureauth-web")
    access_token_minutes: int = int(
        os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")
    )

    db_host: str = os.getenv("DB_HOST", "")
    db_port: int = int(os.getenv("DB_PORT", "3306"))
    db_user: str = os.getenv("DB_USER", "")
    db_password: str = os.getenv("DB_PASSWORD", "")
    db_name: str = os.getenv("DB_NAME", "")
    db_ssl_ca: str = os.getenv("DB_SSL_CA", "")

    cookie_secure: bool = _bool_env("COOKIE_SECURE", False)

    frontend_origins: tuple[str, ...] = tuple(
        origin.strip()
        for origin in os.getenv(
            "FRONTEND_ORIGINS",
            "http://localhost:5173,https://secure-jwt-authentication-system-frontend.onrender.com",
        ).split(",")
        if origin.strip()
    )

    def validate(self) -> None:
        if len(self.secret_key) < 32:
            raise RuntimeError(
                "JWT_SECRET_KEY must be set and contain at least 32 characters."
            )

        missing = [
            name
            for name, value in {
                "DB_HOST": self.db_host,
                "DB_USER": self.db_user,
                "DB_PASSWORD": self.db_password,
                "DB_NAME": self.db_name,
            }.items()
            if not value
        ]

        if missing:
            raise RuntimeError(
                "Missing required database environment variables: "
                + ", ".join(missing)
            )

        if self.access_token_minutes < 5:
            raise RuntimeError(
                "ACCESS_TOKEN_EXPIRE_MINUTES must be at least 5."
            )


settings = Settings()
