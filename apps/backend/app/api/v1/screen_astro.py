"""Astro BFF endpoint — celestial events + space weather."""

from datetime import datetime, timezone
from fastapi import APIRouter, Query

from app.services.space_weather import fetch_space_weather
# Assuming you have weather fetching and celestial computing similar to dashboard
from app.api.v1.screen_dashboard import _fetch_weather_live, async_compute_celestial_data
import schemas

router = APIRouter()

@router.get("/astro", response_model=schemas.AstroPlannerPayload)
async def get_astro_data(
    lat: float = Query(..., ge=-90, le=90, description="Latitude"),
    lon: float = Query(..., ge=-180, le=180, description="Longitude"),
):
    import asyncio
    
    # Fetch all necessary data concurrently
    weather_task = asyncio.create_task(_fetch_weather_live(lat, lon))
    celestial_task = asyncio.create_task(async_compute_celestial_data(lat, lon))
    space_weather_task = asyncio.create_task(fetch_space_weather())
    
    weather = await weather_task
    celestial = await celestial_task
    space_weather = await space_weather_task
    
    # Placeholder for seeing forecast (would typically come from a specific atmospheric model)
    seeing_forecast = []
    
    return schemas.AstroPlannerPayload(
        celestial=celestial,
        seeing_forecast=seeing_forecast,
        weather=weather,
        space_weather=space_weather,
        last_updated=datetime.now(timezone.utc)
    )
