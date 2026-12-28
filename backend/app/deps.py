import hmac
from typing import Any

from fastapi import Cookie, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWTError
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .models import RevokedToken, User
from .security import ACCESS_KIND, decode_access_token, token_fingerprint


bearer_scheme = HTTPBearer(auto_error=False)


def unauthorized() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Autenticação necessária",
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_token_payload(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    cookie_token: str | None = Cookie(
        default=None, alias=settings.access_token_cookie_name
    ),
) -> dict[str, Any]:
    token = credentials.credentials if credentials else cookie_token
    if not token:
        raise unauthorized()
    try:
        return decode_access_token(token)
    except PyJWTError:
        raise unauthorized() from None


def get_current_user(
    payload: dict[str, Any] = Depends(get_token_payload),
    db: Session = Depends(get_db),
) -> User:
    subject = payload.get("sub")
    kind = payload.get("type")
    fingerprint = payload.get("pf")
    jti = payload.get("jti")
    if (
        not isinstance(subject, str)
        or not subject.isdecimal()
        or len(subject) > 20
        or kind != ACCESS_KIND
        or not isinstance(fingerprint, str)
        or not isinstance(jti, str)
        or len(jti) != 36
    ):
        raise unauthorized()

    if db.get(RevokedToken, jti) is not None:
        raise unauthorized()

    user = db.get(User, int(subject))
    if (
        user is None
        or not user.active
        or not hmac.compare_digest(fingerprint, token_fingerprint(user))
    ):
        raise unauthorized()

    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso exclusivo para administradores",
        )
    return user
