from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from ..config import settings
from ..database import get_db
from ..deps import get_current_user, get_token_payload
from ..models import RevokedToken, User
from ..rate_limit import rate_limit
from ..schemas import (
    AuthStatus,
    LoginRequest,
    PasswordChangeRequest,
    TokenResponse,
    UserOut,
)
from ..security import create_access_token, hash_password, verify_password


router = APIRouter()

login_rate_limit = rate_limit("login")
change_password_rate_limit = rate_limit("change_password")


def users_count(db: Session) -> int:
    return db.scalar(select(func.count(User.id))) or 0


def set_access_cookie(response: Response, token: str) -> None:
    response.set_cookie(
        key=settings.access_token_cookie_name,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite="strict",
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )


@router.get("/status", response_model=AuthStatus)
def auth_status(db: Session = Depends(get_db)) -> AuthStatus:
    return AuthStatus(needs_setup=users_count(db) == 0)


@router.post("/login", response_model=TokenResponse)
def login(
    data: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
    _: None = Depends(login_rate_limit),
) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if (
        user is None
        or not user.active
        or not verify_password(data.password, user.password_hash)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED, detail="E-mail ou senha inválidos"
        )

    token = create_access_token(user)
    set_access_cookie(response, token)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/change-password", response_model=TokenResponse)
def change_password(
    data: PasswordChangeRequest,
    response: Response,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
    _: None = Depends(change_password_rate_limit),
) -> TokenResponse:
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Senha atual incorreta"
        )

    user.password_hash = hash_password(data.new_password)
    db.commit()
    db.refresh(user)
    token = create_access_token(user)
    set_access_cookie(response, token)
    return TokenResponse(access_token=token, user=UserOut.model_validate(user))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    response: Response,
    payload: dict[str, Any] = Depends(get_token_payload),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> None:
    now = datetime.now(timezone.utc)
    db.execute(delete(RevokedToken).where(RevokedToken.expires_at <= now))
    expires_at = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
    db.merge(RevokedToken(jti=payload["jti"], expires_at=expires_at))
    db.commit()
    response.delete_cookie(settings.access_token_cookie_name, path="/")


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)) -> User:
    return user
