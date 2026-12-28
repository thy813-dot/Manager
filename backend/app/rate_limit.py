import math
import time
from collections.abc import Callable
from threading import Lock

from fastapi import HTTPException, Request, status

from .config import settings


class RateLimiter:
    def __init__(self) -> None:
        self._hits: dict[tuple[str, str], list[float]] = {}
        self._lock = Lock()

    def check(self, scope: str, client: str, limit: int, window_seconds: int) -> None:
        key = (scope, client)
        now = time.monotonic()
        with self._lock:
            hits = [
                hit for hit in self._hits.get(key, []) if now - hit < window_seconds
            ]
            if len(hits) >= limit:
                retry_after = max(1, math.ceil(window_seconds - (now - hits[0])))
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Muitas tentativas. Tente novamente em instantes",
                    headers={"Retry-After": str(retry_after)},
                )
            hits.append(now)
            self._hits[key] = hits

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = RateLimiter()


def rate_limit(scope: str) -> Callable[[Request], None]:
    def dependency(request: Request) -> None:
        limit = getattr(settings, f"{scope}_rate_limit")
        client = request.client.host if request.client else "unknown"
        rate_limiter.check(scope, client, limit, settings.rate_limit_window_seconds)

    return dependency
