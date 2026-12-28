from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from . import frontend
from .database import engine
from .routers import auth, equipment, inspections, maintenances, service_orders, users


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    from . import models

    models.Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Clinical Engineering API", version="0.4.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()
    ],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path.startswith("/api"):
        response.headers["Cache-Control"] = "no-store"
        response.headers["Content-Security-Policy"] = (
            "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"
        )
    return response


app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(equipment.router, prefix="/api/equipment", tags=["equipment"])
app.include_router(
    maintenances.router, prefix="/api/maintenances", tags=["maintenances"]
)
app.include_router(
    service_orders.router, prefix="/api/service-orders", tags=["service-orders"]
)
app.include_router(inspections.router, prefix="/api/inspections", tags=["inspections"])


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(frontend.router)
