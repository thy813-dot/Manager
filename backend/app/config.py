import secrets

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    database_url: str = "sqlite:///./clinical_engineering.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"
    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 480


settings = Settings()

if not settings.jwt_secret_key:
    if not settings.database_url.startswith("sqlite"):
        raise RuntimeError(
            "JWT_SECRET_KEY must be configured when using a non-SQLite database"
        )
    settings.jwt_secret_key = secrets.token_urlsafe(32)
