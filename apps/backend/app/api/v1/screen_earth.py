"""Earth Science BFF endpoint — seismic + AQI + UV."""

from datetime import datetime, timezone
from fastapi import APIRouter, Query

from app.services.seismic import fetch_nearby_earthquakes
from app.services.aqi import fetch_aqi
from app.services.gdacs import fetch_global_disasters
import schemas

router = APIRouter()


@router.get("/earth", response_model=schemas.EarthSciencePayload)
async def get_earth_science(
    lat: float = Query(..., ge=-90, le=90, description="Latitude"),
    lon: float = Query(..., ge=-180, le=180, description="Longitude"),
):
    # Fetch all data concurrently
    import asyncio
    earthquakes_task = asyncio.create_task(fetch_nearby_earthquakes(lat, lon))
    aqi_task = asyncio.create_task(fetch_aqi(lat, lon))
    disasters_task = asyncio.create_task(fetch_global_disasters())

    earthquakes = await earthquakes_task
    aqi = await aqi_task
    disasters = await disasters_task

    return schemas.EarthSciencePayload(
        earthquakes=earthquakes,
        global_alerts=disasters,
        aqi=aqi,
        last_updated=datetime.now(timezone.utc),
    )
