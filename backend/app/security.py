import hashlib
import hmac
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import uuid4

import jwt
from pwdlib import PasswordHash

from .config import settings
from .models import User


JWT_ALGORITHM = "HS256"
JWT_ISSUER = "clinical-engineering-api"
JWT_AUDIENCE = "clinical-engineering-web"
ACCESS_KIND = "access"

password_hash = PasswordHash.recommended()


def validate_password(password: str) -> str:
    if len(password) < 12:
        raise ValueError("A senha deve ter pelo menos 12 caracteres")
    if not any(character.isalpha() for character in password) or not any(
        character.isdigit() for character in password
    ):
        raise ValueError("A senha deve conter letras e números")
    return password


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    return password_hash.verify(password, hashed)


def token_fingerprint(user: User) -> str:
    return hmac.new(
        settings.jwt_secret_key.encode("utf-8"),
        user.password_hash.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def create_access_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "jti": str(uuid4()),
        "type": ACCESS_KIND,
        "role": user.role,
        "pf": token_fingerprint(user),
        "iss": JWT_ISSUER,
        "aud": JWT_AUDIENCE,
        "iat": now,
        "exp": now + timedelta(minutes=settings.access_token_expire_minutes),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=JWT_ALGORITHM)


def decode_access_token(token: str) -> dict[str, Any]:
    return jwt.decode(
        token,
        settings.jwt_secret_key,
        algorithms=[JWT_ALGORITHM],
        issuer=JWT_ISSUER,
        audience=JWT_AUDIENCE,
    )
