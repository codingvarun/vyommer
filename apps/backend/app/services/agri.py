"""Agricultural intelligence service — soil data + crop advisory rules."""

import httpx
import logging
from datetime import datetime, timezone

import schemas

logger = logging.getLogger(__name__)

SOIL_URL = "https://api.open-meteo.com/v1/forecast"


async def fetch_agri_metrics(lat: float, lon: float) -> schemas.BioAgriMetrics | None:
    """Fetch soil + agri data from Open-Meteo Soil API."""
    try:
        params = {
            "latitude": lat,
            "longitude": lon,
            "hourly": "soil_moisture_0_to_1cm,soil_temperature_0cm,temperature_2m,precipitation",
            "daily": "temperature_2m_min,precipitation_sum,uv_index_max",
            "timezone": "UTC",
            "forecast_days": 1,
        }
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(SOIL_URL, params=params)
            resp.raise_for_status()
            data = resp.json()

        hourly = data.get("hourly", {})
        daily = data.get("daily", {})

        # Get current hour values (index 0 ~ most recent)
        now_hour = datetime.now(timezone.utc).hour
        idx = min(now_hour, len(hourly.get("soil_moisture_0_to_1cm", [])) - 1)

        soil_moisture = hourly.get("soil_moisture_0_to_1cm", [None])[idx]
        soil_temp = hourly.get("soil_temperature_0cm", [None])[idx]
        current_temp = hourly.get("temperature_2m", [None])[idx]
        current_precip = hourly.get("precipitation", [None])[idx]

        # Convert soil moisture from m³/m³ to percentage (0-100)
        soil_moisture_pct = (soil_moisture * 100) if soil_moisture is not None else None

        # Daily aggregates
        temp_min = daily.get("temperature_2m_min", [None])[0]
        precip_sum = daily.get("precipitation_sum", [None])[0]
        uv_max = daily.get("uv_index_max", [None])[0]

        # Rule-based crop advisories
        advisories: list[schemas.CropAdvisory] = []
        flags: list[str] = []

        if temp_min is not None and temp_min < 4:
            flags.append("frost_risk")
            advisories.append(schemas.CropAdvisory(
                crop_type="General",
                advisory_text=f"Frost risk tonight. Min temperature expected: {temp_min:.1f}°C. Cover sensitive crops.",
                confidence_score=0.85,
                condition_flags=["frost_risk"],
            ))

        if precip_sum is not None and precip_sum > 50:
            flags.append("excess_rain")
            advisories.append(schemas.CropAdvisory(
                crop_type="General",
                advisory_text=f"Heavy rainfall expected: {precip_sum:.0f}mm today. Risk of waterlogging. Ensure field drainage.",
                confidence_score=0.9,
                condition_flags=["excess_rain"],
            ))

        if soil_moisture_pct is not None and soil_moisture_pct < 20:
            flags.append("irrigation_needed")
            advisories.append(schemas.CropAdvisory(
                crop_type="General",
                advisory_text=f"Soil moisture critically low at {soil_moisture_pct:.0f}%. Irrigation recommended.",
                confidence_score=0.8,
                condition_flags=["irrigation_needed"],
            ))

        if uv_max is not None and uv_max > 8:
            advisories.append(schemas.CropAdvisory(
                crop_type="General",
                advisory_text=f"Extreme UV index ({uv_max:.1f}). Avoid field work between 11AM-3PM.",
                confidence_score=0.95,
                condition_flags=["high_uv"],
            ))

        if not advisories:
            advisories.append(schemas.CropAdvisory(
                crop_type="General",
                advisory_text="Conditions favorable. No alerts for crops.",
                confidence_score=1.0,
                condition_flags=[],
            ))

        # UV categorization
        uv_cat = "Low"
        if uv_max is not None:
            if uv_max >= 11: uv_cat = "Extreme"
            elif uv_max >= 8: uv_cat = "Very High"
            elif uv_max >= 6: uv_cat = "High"
            elif uv_max >= 3: uv_cat = "Moderate"

        return schemas.BioAgriMetrics(
            latitude=lat,
            longitude=lon,
            timestamp=datetime.now(timezone.utc),
            aqi_value=0,  # Filled separately if needed
            aqi_category="Unknown",
            uv_index=uv_max or 0,
            uv_category=uv_cat,
            soil_moisture_percent=soil_moisture_pct,
            soil_temperature_c=soil_temp,
            crop_advisories=advisories,
            source="open-meteo-soil",
            generated_at=datetime.now(timezone.utc),
        )

    except Exception as e:
        logger.error(f"Failed to fetch agricultural data: {e}")
        return None
