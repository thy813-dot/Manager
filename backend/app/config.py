import secrets

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite:///./clinical_engineering.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    jwt_secret_key: str = ""
    access_token_expire_minutes: int = 60
    access_token_cookie_name: str = "clinical_engineering_token"
    cookie_secure: bool | None = None
    rate_limit_window_seconds: int = 60
    login_rate_limit: int = 10
    change_password_rate_limit: int = 5
    auto_create_tables: bool | None = None


settings = Settings()

if not settings.jwt_secret_key:
    if not settings.database_url.startswith("sqlite"):
        raise RuntimeError(
            "JWT_SECRET_KEY must be configured when using a non-SQLite database"
        )
    settings.jwt_secret_key = secrets.token_urlsafe(32)

if len(settings.jwt_secret_key.encode("utf-8")) < 32:
    raise RuntimeError("JWT_SECRET_KEY must contain at least 32 bytes")

if settings.auto_create_tables is None:
    settings.auto_create_tables = settings.database_url.startswith("sqlite")

if settings.cookie_secure is None:
    settings.cookie_secure = not settings.database_url.startswith("sqlite")

if not settings.access_token_cookie_name:
    raise RuntimeError("ACCESS_TOKEN_COOKIE_NAME must not be empty")

if "*" in [origin.strip() for origin in settings.cors_origins.split(",")]:
    raise RuntimeError("CORS_ORIGINS must not contain wildcards")

if (
    min(
        settings.login_rate_limit,
        settings.change_password_rate_limit,
        settings.rate_limit_window_seconds,
    )
    < 1
):
    raise RuntimeError("Rate limits and rate limit window must be positive")

if not 1 <= settings.access_token_expire_minutes <= 1440:
    raise RuntimeError("Access token expiration must be between 1 minute and 24 hours")
