from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import engine
from .routers import auth, equipment, inspections, maintenances, service_orders, users


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    from . import models

    models.Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="Clinical Engineering API", version="0.2.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
