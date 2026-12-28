import secrets

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite:///./clinical_engineering.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    jwt_secret_key: str = ""
    access_token_expire_minutes: int = 60
    rate_limit_window_seconds: int = 60
    login_rate_limit: int = 10
    register_rate_limit: int = 5
    change_password_rate_limit: int = 5


settings = Settings()

if not settings.jwt_secret_key:
    if not settings.database_url.startswith("sqlite"):
        raise RuntimeError(
            "JWT_SECRET_KEY must be configured when using a non-SQLite database"
        )
    settings.jwt_secret_key = secrets.token_urlsafe(32)

if (
    min(
        settings.login_rate_limit,
        settings.register_rate_limit,
        settings.change_password_rate_limit,
        settings.rate_limit_window_seconds,
    )
    < 1
):
    raise RuntimeError("Rate limits and rate limit window must be positive")

if not 1 <= settings.access_token_expire_minutes <= 1440:
    raise RuntimeError("Access token expiration must be between 1 minute and 24 hours")
