import asyncio
import httpx
import logging
import json
from datetime import datetime, timezone
import redis
from celery import shared_task

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.config import settings
from app.database import async_session
from app.models.location import Location
from app.models.weather import WeatherForecastRecord

logger = logging.getLogger(__name__)

# Basic sync redis client for caching
redis_client = redis.from_url(settings.redis_url)

async def _ingest_weather_async():
    """Async core logic for ingesting weather from Open-Meteo."""
    async with async_session() as db:
        # Get all locations to update
        query = select(Location)
        result = await db.execute(query)
        locations = result.scalars().all()

        if not locations:
            logger.info("No locations found for weather ingestion.")
            return

        async with httpx.AsyncClient() as client:
            for loc in locations:
                url = f"{settings.open_meteo_base_url}/forecast"
                params = {
                    "latitude": loc.latitude,
                    "longitude": loc.longitude,
                    "hourly": "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation_probability,precipitation,wind_speed_10m,wind_direction_10m,visibility,surface_pressure,uv_index,weather_code,cloud_cover,cloud_cover_low,cloud_cover_mid,cloud_cover_high",
                    "daily": "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum,precipitation_probability_max,wind_speed_10m_max",
                    "timezone": "UTC"
                }

                try:
                    response = await client.get(url, params=params, timeout=10.0)
                    response.raise_for_status()
                    data = response.json()
                    
                    from schemas import WeatherForecast, HourlyForecast, DailyForecast, CloudLayers
                    
                    hourly_arr = []
                    h_data = data.get("hourly", {})
                    for i in range(len(h_data.get("time", []))):
                        hourly_arr.append(
                            HourlyForecast(
                                timestamp=datetime.fromisoformat(h_data["time"][i] + ":00Z"),
                                temperature_c=h_data.get("temperature_2m", [])[i],
                                feels_like_c=h_data.get("apparent_temperature", [])[i],
                                humidity_percent=h_data.get("relative_humidity_2m", [])[i],
                                precipitation_probability=h_data.get("precipitation_probability", [])[i],
                                precipitation_mm=h_data.get("precipitation", [])[i],
                                wind_speed_kmh=h_data.get("wind_speed_10m", [])[i],
                                wind_direction_deg=h_data.get("wind_direction_10m", [])[i],
                                visibility_km=h_data.get("visibility", [])[i] / 1000.0, # Convert m to km
                                pressure_hpa=h_data.get("surface_pressure", [])[i],
                                uv_index=h_data.get("uv_index", [])[i],
                                cloud_layers=CloudLayers(
                                    high=h_data.get("cloud_cover_high", [])[i],
                                    medium=h_data.get("cloud_cover_mid", [])[i],
                                    low=h_data.get("cloud_cover_low", [])[i],
                                    total=h_data.get("cloud_cover", [])[i]
                                ),
                                weather_code=h_data.get("weather_code", [])[i]
                            )
                        )
                        
                    daily_arr = []
                    d_data = data.get("daily", {})
                    for i in range(len(d_data.get("time", []))):
                        daily_arr.append(
                            DailyForecast(
                                date=d_data["time"][i],
                                temperature_max_c=d_data.get("temperature_2m_max", [])[i],
                                temperature_min_c=d_data.get("temperature_2m_min", [])[i],
                                precipitation_probability_max=d_data.get("precipitation_probability_max", [])[i],
                                precipitation_sum_mm=d_data.get("precipitation_sum", [])[i],
                                sunrise=datetime.fromisoformat(d_data.get("sunrise", [])[i] + "Z"),
                                sunset=datetime.fromisoformat(d_data.get("sunset", [])[i] + "Z"),
                                uv_index_max=d_data.get("uv_index_max", [])[i],
                                wind_speed_max_kmh=d_data.get("wind_speed_10m_max", [])[i],
                                weather_code=d_data.get("weather_code", [])[i]
                            )
                        )
                        
                    weather_forecast = WeatherForecast(
                        latitude=loc.latitude,
                        longitude=loc.longitude,
                        generated_at=datetime.now(timezone.utc),
                        source="open-meteo",
                        hourly=hourly_arr,
                        daily=daily_arr
                    )
                    
                    # Create DB record for history
                    record = WeatherForecastRecord(
                        location_id=loc.id,
                        generated_at=weather_forecast.generated_at,
                        source=weather_forecast.source,
                        hourly=[h.model_dump(mode="json") for h in hourly_arr],
                        daily=[d.model_dump(mode="json") for d in daily_arr]
                    )
                    db.add(record)
                    await db.commit()

                    # Set to Redis cache with 10 min TTL (600s)
                    cache_key = f"weather_cache:{loc.latitude}:{loc.longitude}"
                    redis_client.setex(cache_key, 600, weather_forecast.model_dump_json())
                    
                    logger.info(f"Weather updated for location {loc.name} ({loc.latitude}, {loc.longitude})")
                except Exception as e:
                    logger.error(f"Failed to fetch weather for {loc.name}: {e}")
                    await db.rollback()

@shared_task
def ingest_weather():
    """Celery beat task to trigger weather ingestion."""
    logger.info("Starting scheduled weather ingestion")
    asyncio.run(_ingest_weather_async())
