"""Tests for the health check endpoint."""

import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client():
    """Async HTTP client for testing FastAPI endpoints."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac


@pytest.mark.asyncio
async def test_health_check_returns_200(client):
    """Health check should return 200 with status 'healthy'."""
    response = await client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "vyommer-api"
    assert data["version"] == "0.1.0"
    assert "timestamp" in data


@pytest.mark.asyncio
async def test_health_check_timestamp_is_iso_format(client):
    """Health check timestamp should be valid ISO 8601."""
    from datetime import datetime

    response = await client.get("/health")
    data = response.json()
    # Should not raise ValueError
    parsed = datetime.fromisoformat(data["timestamp"])
    assert parsed is not None
