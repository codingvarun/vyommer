import json
from datetime import datetime, timezone
import httpx
import redis.asyncio as redis
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from app.database import get_db
from app.config import settings
from app.models.alerts import CAPAlertRecord
from app.services.astronomy import async_compute_celestial_data
import schemas

router = APIRouter()
redis_client = redis.from_url(settings.redis_url)


async def _fetch_weather_live(lat: float, lon: float) -> schemas.WeatherForecast:
    """Fetch a fresh WeatherForecast from Open-Meteo for any coordinate."""
    url = f"{settings.open_meteo_base_url}/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "hourly": (
            "temperature_2m,relative_humidity_2m,apparent_temperature,"
            "precipitation_probability,precipitation,wind_speed_10m,"
            "wind_direction_10m,visibility,surface_pressure,uv_index,"
            "weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high"
        ),
        "daily": (
            "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,"
            "uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max"
        ),
        "timezone": "UTC",
        "forecast_days": 7,
    }
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()

    hourly_arr = []
    h = data.get("hourly", {})
    for i in range(len(h.get("time", []))):
        hourly_arr.append(schemas.HourlyForecast(
            timestamp=datetime.fromisoformat(h["time"][i] + ":00Z"),
            temperature_c=h.get("temperature_2m", [])[i],
            feels_like_c=h.get("apparent_temperature", [])[i],
            humidity_percent=h.get("relative_humidity_2m", [])[i],
            precipitation_probability=h.get("precipitation_probability", [])[i],
            precipitation_mm=h.get("precipitation", [])[i],
            wind_speed_kmh=h.get("wind_speed_10m", [])[i],
            wind_direction_deg=h.get("wind_direction_10m", [])[i],
            visibility_km=h.get("visibility", [])[i] / 1000.0,
            pressure_hpa=h.get("surface_pressure", [])[i],
            uv_index=h.get("uv_index", [])[i],
            cloud_layers=schemas.CloudLayers(
                high=h.get("cloud_cover_high", [])[i],
                medium=h.get("cloud_cover_mid", [])[i],
                low=h.get("cloud_cover_low", [])[i],
                total=h.get("cloud_cover", [])[i],
            ),
            weather_code=h.get("weather_code", [])[i],
        ))

    daily_arr = []
    d = data.get("daily", {})
    for i in range(len(d.get("time", []))):
        daily_arr.append(schemas.DailyForecast(
            date=d["time"][i],
            temperature_max_c=d.get("temperature_2m_max", [])[i],
            temperature_min_c=d.get("temperature_2m_min", [])[i],
            precipitation_probability_max=d.get("precipitation_probability_max", [])[i],
            precipitation_sum_mm=d.get("precipitation_sum", [])[i],
            sunrise=datetime.fromisoformat(d.get("sunrise", [])[i] + "Z"),
            sunset=datetime.fromisoformat(d.get("sunset", [])[i] + "Z"),
            uv_index_max=d.get("uv_index_max", [])[i],
            wind_speed_max_kmh=d.get("wind_speed_10m_max", [])[i],
            weather_code=d.get("weather_code", [])[i],
        ))

    return schemas.WeatherForecast(
        latitude=lat,
        longitude=lon,
        generated_at=datetime.now(timezone.utc),
        source="open-meteo",
        hourly=hourly_arr,
        daily=daily_arr,
    )


@router.get("/dashboard", response_model=schemas.DashboardPayload)
async def get_dashboard(
    lat: float = Query(..., ge=-90, le=90, description="Latitude"),
    lon: float = Query(..., ge=-180, le=180, description="Longitude"),
    db: AsyncSession = Depends(get_db)
):
    # 1. Try Redis cache first (10-minute TTL)
    cache_key = f"weather_cache:{lat}:{lon}"
    cached_weather_str = await redis_client.get(cache_key)

    if cached_weather_str:
        weather_forecast = schemas.WeatherForecast.model_validate_json(cached_weather_str)
    else:
        # Cache miss → fetch live from Open-Meteo and warm the cache
        try:
            weather_forecast = await _fetch_weather_live(lat, lon)
            await redis_client.setex(cache_key, 600, weather_forecast.model_dump_json())
        except Exception as exc:
            raise HTTPException(status_code=503, detail=f"Weather service unavailable: {exc}")


    # 2. Fetch active CAP Alerts intersecting Point(lon, lat) using PostGIS
    point_wkt = f"SRID=4326;POINT({lon} {lat})"
    active_alerts_query = select(CAPAlertRecord).where(
        func.ST_Intersects(CAPAlertRecord.geom, func.ST_GeomFromEWKT(point_wkt))
    )
    
    alerts_result = await db.execute(active_alerts_query)
    alert_records = alerts_result.scalars().all()
    
    active_alerts = []
    for record in alert_records:
        active_alerts.append(schemas.CAPAlert(
            identifier=record.identifier,
            sender=record.sender,
            sent=record.sent,
            msg_type=record.msg_type,
            scope=record.scope,
            event=record.event,
            urgency=schemas.AlertUrgency(record.urgency),
            severity=schemas.AlertSeverity(record.severity),
            certainty=schemas.AlertCertainty(record.certainty),
            headline=record.headline,
            description=record.description,
            instruction=record.instruction,
            effective=record.effective,
            expires=record.expires,
            source=record.source,
            generated_at=record.generated_at
        ))

    # 3. Fetch AQI and celestial data concurrently
    import asyncio
    from app.services.aqi import fetch_aqi

    celestial_task = asyncio.create_task(async_compute_celestial_data(lat, lon))
    aqi_task = asyncio.create_task(fetch_aqi(lat, lon))

    celestial = await celestial_task
    aqi = await aqi_task

    return schemas.DashboardPayload(
        weather=weather_forecast,
        active_alerts=active_alerts,
        aqi=aqi,
        celestial_events=celestial,
        last_updated=datetime.now(timezone.utc)
    )

