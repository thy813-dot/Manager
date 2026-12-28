import time
from collections.abc import Callable

from fastapi import HTTPException, Request, status
from sqlalchemy import delete
from sqlalchemy.dialects.postgresql import insert as postgresql_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from .config import settings
from .database import SessionLocal
from .models import RateLimitBucket


class RateLimiter:
    def check(self, scope: str, client: str, limit: int, window_seconds: int) -> None:
        now = int(time.time())
        window_start = (now // window_seconds) * window_seconds

        if settings.database_url.startswith("postgresql"):
            insert = postgresql_insert
        elif settings.database_url.startswith("sqlite"):
            insert = sqlite_insert
        else:
            raise RuntimeError("Unsupported database for rate limiting")

        statement = (
            insert(RateLimitBucket)
            .values(
                scope=scope,
                client=client,
                window_start=window_start,
                count=1,
            )
            .on_conflict_do_update(
                index_elements=["scope", "client", "window_start"],
                set_={"count": RateLimitBucket.count + 1},
            )
            .returning(RateLimitBucket.count)
        )

        with SessionLocal() as db:
            count = db.scalar(statement)
            db.execute(
                delete(RateLimitBucket).where(
                    RateLimitBucket.window_start < window_start - window_seconds
                )
            )
            db.commit()

        if count is None or count > limit:
            retry_after = max(1, window_seconds - (now - window_start))
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Muitas tentativas. Tente novamente em instantes",
                headers={"Retry-After": str(retry_after)},
            )

    def reset(self) -> None:
        with SessionLocal() as db:
            db.execute(delete(RateLimitBucket))
            db.commit()


rate_limiter = RateLimiter()


def rate_limit(scope: str) -> Callable[[Request], None]:
    def dependency(request: Request) -> None:
        limit = getattr(settings, f"{scope}_rate_limit")
        client = request.client.host if request.client else "unknown"
        rate_limiter.check(scope, client, limit, settings.rate_limit_window_seconds)

    return dependency
