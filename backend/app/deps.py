import hmac

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt import PyJWTError
from sqlalchemy.orm import Session

from .database import get_db
from .models import User
from .security import decode_access_token, token_fingerprint


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    unauthorized = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Autenticação necessária",
        headers={"WWW-Authenticate": "Bearer"},
    )

    if credentials is None:
        raise unauthorized

    try:
        payload = decode_access_token(credentials.credentials)
    except PyJWTError:
        raise unauthorized from None

    subject = payload.get("sub")
    token_type = payload.get("type")
    fingerprint = payload.get("pf")
    if (
        not isinstance(subject, str)
        or not subject.isdecimal()
        or token_type != "access"
        or not isinstance(fingerprint, str)
    ):
        raise unauthorized

    user = db.get(User, int(subject))
    if (
        user is None
        or not user.active
        or not hmac.compare_digest(fingerprint, token_fingerprint(user))
    ):
        raise unauthorized

    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso exclusivo para administradores",
        )
    return user
