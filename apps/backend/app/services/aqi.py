"""AQI service — fetches Air Quality Index from Open-Meteo Air Quality API."""

import httpx
import logging
from datetime import datetime, timezone

import schemas

logger = logging.getLogger(__name__)

AQI_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"


def _classify_aqi(value: int) -> tuple[str, str]:
    """Return (category, hex_color) for a given AQI value using 6-level scale."""
    if value <= 50:
        return "Good", "#22c55e"
    elif value <= 100:
        return "Moderate", "#eab308"
    elif value <= 150:
        return "Unhealthy for Sensitive Groups", "#f97316"
    elif value <= 200:
        return "Unhealthy", "#ef4444"
    elif value <= 300:
        return "Very Unhealthy", "#a855f7"
    else:
        return "Hazardous", "#7f1d1d"


async def fetch_aqi(lat: float, lon: float) -> schemas.AQISummary | None:
    """Fetch current AQI from Open-Meteo Air Quality API."""
    try:
        params = {
            "latitude": lat,
            "longitude": lon,
            "current": "us_aqi,pm10,pm2_5",
        }
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(AQI_URL, params=params)
            resp.raise_for_status()
            data = resp.json()

        current = data.get("current", {})
        aqi_value = current.get("us_aqi")
        if aqi_value is None:
            return None

        aqi_value = int(aqi_value)
        category, color = _classify_aqi(aqi_value)

        return schemas.AQISummary(
            aqi_value=aqi_value,
            aqi_category=category,
            aqi_color=color,
            pm25=current.get("pm2_5"),
            pm10=current.get("pm10"),
        )
    except Exception as e:
        logger.error(f"Failed to fetch AQI data: {e}")
        return None
