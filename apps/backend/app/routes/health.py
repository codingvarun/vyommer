"""Health check routes."""

from datetime import datetime, timezone

from fastapi import APIRouter

router = APIRouter()


@router.get("/health")
async def health_check() -> dict:
    """Basic health check endpoint.

    Returns service status and current timestamp.
    Used by load balancers, CI, and monitoring.
    """
    return {
        "status": "healthy",
        "service": "vyommer-api",
        "version": "0.1.0",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
