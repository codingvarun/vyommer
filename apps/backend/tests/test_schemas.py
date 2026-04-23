"""Tests for shared data schemas validation."""

import pytest
from datetime import datetime, timezone
from schemas import (
    WeatherForecast, HourlyForecast, DailyForecast, CloudLayers,
    CAPAlert, AlertSeverity, AlertUrgency, AlertCertainty,
    BioAgriMetrics, PollenIndex, CropAdvisory
)


def test_weather_forecast_valid():
    """WeatherForecast should accept valid data."""
    cloud = CloudLayers(high=10, medium=20, low=30, total=45)
    hourly = HourlyForecast(
        timestamp=datetime.now(timezone.utc),
        temperature_c=25.5,
        feels_like_c=27.0,
        humidity_percent=65,
        precipitation_probability=10,
        precipitation_mm=0,
        wind_speed_kmh=12,
        wind_direction_deg=180,
        visibility_km=10,
        pressure_hpa=1013.25,
        uv_index=5,
        cloud_layers=cloud,
        weather_code=1,
    )
    daily = DailyForecast(
        date="2026-04-20",
        temperature_max_c=30,
        temperature_min_c=22,
        precipitation_probability_max=20,
        precipitation_sum_mm=0,
        sunrise=datetime.now(timezone.utc),
        sunset=datetime.now(timezone.utc),
        uv_index_max=8,
        wind_speed_max_kmh=15,
        weather_code=1,
    )
    forecast = WeatherForecast(
        latitude=28.6139,
        longitude=77.2090,
        generated_at=datetime.now(timezone.utc),
        source="open-meteo",
        hourly=[hourly],
        daily=[daily],
    )
    assert forecast.latitude == 28.6139
    assert forecast.source == "open-meteo"
    assert len(forecast.hourly) == 1
    assert forecast.stargazing_suitability.value == "amber"


def test_weather_forecast_rejects_invalid_latitude():
    """WeatherForecast should reject latitude outside -90 to 90."""
    from pydantic import ValidationError

    with pytest.raises(ValidationError):
        WeatherForecast(
            latitude=91.0,  # Invalid
            longitude=77.0,
            generated_at=datetime.now(timezone.utc),
            source="test",
            hourly=[],
            daily=[],
        )


def test_cap_alert_valid():
    """CAPAlert should accept valid CAP 1.2 data."""
    alert = CAPAlert(
        identifier="NDMA-2026-001",
        sender="NDMA SACHET",
        sent=datetime.now(timezone.utc),
        msg_type="Alert",
        event="Cyclone Warning",
        urgency=AlertUrgency.IMMEDIATE,
        severity=AlertSeverity.SEVERE,
        certainty=AlertCertainty.LIKELY,
        headline="Severe Cyclone Warning for Gujarat Coast",
        source="sachet",
        generated_at=datetime.now(timezone.utc),
    )
    assert alert.severity == AlertSeverity.SEVERE
    assert alert.identifier == "NDMA-2026-001"


def test_bio_agri_metrics_valid():
    """BioAgriMetrics should accept valid bio/agri data."""
    metrics = BioAgriMetrics(
        latitude=28.6139,
        longitude=77.2090,
        timestamp=datetime.now(timezone.utc),
        aqi_value=142,
        aqi_category="Unhealthy for Sensitive Groups",
        pm25=55.2,
        pm10=89.0,
        pollen_index=PollenIndex(grass=3, tree=2, weed=1, overall=3),
        uv_index=7.5,
        uv_category="High",
        soil_moisture_percent=42.0,
        crop_advisories=[
            CropAdvisory(
                crop_type="wheat",
                growth_stage="tillering",
                advisory_text="Adequate moisture. No irrigation needed for 3 days.",
                confidence_score=0.82,
                condition_flags=["adequate_moisture"],
            )
        ],
        source="cpcb",
        generated_at=datetime.now(timezone.utc),
    )
    assert metrics.aqi_value == 142
    assert len(metrics.crop_advisories) == 1
    assert metrics.crop_advisories[0].confidence_score == 0.82
