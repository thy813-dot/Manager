import getpass

from pydantic import ValidationError
from sqlalchemy import func, select, text
from sqlalchemy.orm import Session

from .config import settings
from .database import SessionLocal
from .models import User
from .schemas import UserCreate
from .security import hash_password


def lock_bootstrap(db: Session) -> None:
    if settings.database_url.startswith("sqlite"):
        db.execute(text("BEGIN IMMEDIATE"))
    else:
        db.execute(
            text("SELECT pg_advisory_xact_lock(:lock_key)"),
            {"lock_key": 847293},
        )


def main() -> int:
    name = input("Nome: ").strip()
    email = input("E-mail: ").strip().lower()
    password = getpass.getpass("Senha: ")

    try:
        data = UserCreate(name=name, email=email, password=password, role="admin")
    except ValidationError as exc:
        errors = exc.errors()
        for error in errors:
            error.pop("input", None)
            error.pop("ctx", None)
            error.pop("url", None)
            print(f"- {error['loc']}: {error['msg']}")
        return 2

    db = SessionLocal()
    try:
        lock_bootstrap(db)
        count = db.scalar(select(func.count(User.id))) or 0
        if count:
            db.rollback()
            print("Já existe um administrador configurado.")
            return 1

        user = User(
            name=data.name,
            email=data.email.lower(),
            password_hash=hash_password(data.password),
            role="admin",
            active=True,
        )
        db.add(user)
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    print("Administrador inicial criado com sucesso.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
