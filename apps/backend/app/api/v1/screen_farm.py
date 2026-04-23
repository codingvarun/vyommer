"""Farm BFF endpoint — soil + crop advisory."""

from datetime import datetime, timezone
from fastapi import APIRouter, Query

from app.services.agri import fetch_agri_metrics
import schemas

router = APIRouter()


@router.get("/farm", response_model=schemas.BioAgriPayload)
async def get_farm_data(
    lat: float = Query(..., ge=-90, le=90, description="Latitude"),
    lon: float = Query(..., ge=-180, le=180, description="Longitude"),
):
    metrics = await fetch_agri_metrics(lat, lon)

    if metrics is None:
        # Return default empty metrics
        metrics = schemas.BioAgriMetrics(
            latitude=lat,
            longitude=lon,
            timestamp=datetime.now(timezone.utc),
            aqi_value=0,
            aqi_category="Unknown",
            uv_index=0,
            uv_category="Unknown",
            source="unavailable",
            generated_at=datetime.now(timezone.utc),
        )

    return schemas.BioAgriPayload(
        metrics=metrics,
        forecast_daily=[],
        last_updated=datetime.now(timezone.utc),
    )
