"""Vyommer Backend - Hyper-local environmental intelligence API."""

from contextlib import asynccontextmanager
from collections.abc import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.routes import health
from app.api.v1.screen_dashboard import router as dashboard_router
from app.api.v1.screen_earth import router as earth_router
from app.api.v1.screen_farm import router as farm_router
from app.api.v1.screen_astro import router as astro_router

@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    """Application startup and shutdown lifecycle."""
    # Startup: initialize connections, caches, etc.
    yield
    # Shutdown: cleanup connections


app = FastAPI(
    title="Vyommer API",
    description="Hyper-local environmental intelligence for astrophotographers, farmers, travelers, and smart home enthusiasts.",
    version="0.2.0",
    lifespan=lifespan,
)

# CORS - allow mobile app connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(health.router, tags=["Health"])
app.include_router(dashboard_router, prefix="/api/v1/screen", tags=["Dashboard"])
app.include_router(earth_router, prefix="/api/v1/screen", tags=["Earth Science"])
app.include_router(farm_router, prefix="/api/v1/screen", tags=["Farm"])
app.include_router(astro_router, prefix="/api/v1/screen", tags=["Astro"])

