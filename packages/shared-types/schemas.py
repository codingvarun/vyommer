"""
Vyommer Shared Data Schemas (Pydantic v2)

These are the canonical data objects referenced in the TDD.
The mobile app's TypeScript types should mirror these exactly.
All timestamps are ISO 8601 UTC. All coordinates are WGS 84.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field


# ──────────────────────────────────────────────
# Enums
# ──────────────────────────────────────────────


class AlertSeverity(str, Enum):
    EXTREME = "Extreme"
    SEVERE = "Severe"
    MODERATE = "Moderate"
    MINOR = "Minor"
    UNKNOWN = "Unknown"


class AlertUrgency(str, Enum):
    IMMEDIATE = "Immediate"
    EXPECTED = "Expected"
    FUTURE = "Future"
    PAST = "Past"
    UNKNOWN = "Unknown"


class AlertCertainty(str, Enum):
    OBSERVED = "Observed"
    LIKELY = "Likely"
    POSSIBLE = "Possible"
    UNLIKELY = "Unlikely"
    UNKNOWN = "Unknown"


class SuitabilityLevel(str, Enum):
    """Traffic-light suitability indicator for dashboard."""
    GOOD = "green"
    MODERATE = "amber"
    POOR = "red"


class AntoniadiScale(int, Enum):
    """Atmospheric seeing quality scale (I = perfect, V = very bad)."""
    I = 1
    II = 2
    III = 3
    IV = 4
    V = 5


# ──────────────────────────────────────────────
# Core Data Objects
# ──────────────────────────────────────────────


class CloudLayers(BaseModel):
    """Cloud coverage breakdown by altitude layer (percentage 0-100)."""
    high: float = Field(ge=0, le=100, description="High clouds (cirrus, >6km)")
    medium: float = Field(ge=0, le=100, description="Mid clouds (alto, 2-6km)")
    low: float = Field(ge=0, le=100, description="Low clouds (stratus, <2km)")
    total: float = Field(ge=0, le=100, description="Total cloud cover")


class HourlyForecast(BaseModel):
    """Single hour forecast data point."""
    timestamp: datetime
    temperature_c: float
    feels_like_c: float
    humidity_percent: float = Field(ge=0, le=100)
    precipitation_probability: float = Field(ge=0, le=100)
    precipitation_mm: float = Field(ge=0)
    wind_speed_kmh: float = Field(ge=0)
    wind_direction_deg: float = Field(ge=0, le=360)
    visibility_km: float = Field(ge=0)
    pressure_hpa: float
    uv_index: float = Field(ge=0)
    cloud_layers: CloudLayers
    weather_code: int = Field(description="WMO weather interpretation code")


class DailyForecast(BaseModel):
    """Single day forecast summary."""
    date: str = Field(description="ISO 8601 date (YYYY-MM-DD)")
    temperature_max_c: float
    temperature_min_c: float
    precipitation_probability_max: float = Field(ge=0, le=100)
    precipitation_sum_mm: float = Field(ge=0)
    sunrise: datetime
    sunset: datetime
    uv_index_max: float = Field(ge=0)
    wind_speed_max_kmh: float = Field(ge=0)
    weather_code: int


class WeatherForecast(BaseModel):
    """Complete weather forecast for a location.

    Modeled after FIWARE NGSI standards as specified in TDD.
    Contains both hourly (168h / 7-day) and daily (7-day) forecasts.
    """
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    elevation_m: float | None = None
    timezone: str = "UTC"
    generated_at: datetime
    source: str = Field(description="Data source identifier (e.g., 'open-meteo', 'imd')")
    hourly: list[HourlyForecast]
    daily: list[DailyForecast]

    # Derived suitability scores (computed by backend)
    stargazing_suitability: SuitabilityLevel = SuitabilityLevel.MODERATE
    farming_suitability: SuitabilityLevel = SuitabilityLevel.MODERATE
    travel_suitability: SuitabilityLevel = SuitabilityLevel.MODERATE


# ──────────────────────────────────────────────
# Celestial Events
# ──────────────────────────────────────────────


class CelestialBody(str, Enum):
    SUN = "sun"
    MOON = "moon"
    MERCURY = "mercury"
    VENUS = "venus"
    MARS = "mars"
    JUPITER = "jupiter"
    SATURN = "saturn"
    URANUS = "uranus"
    NEPTUNE = "neptune"

class LightPollutionLevel(str, Enum):
    NEGLIGIBLE = "Negligible"
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"

class DeepSkyObject(BaseModel):
    name: str
    type: str
    distance_ly: float
    altitude_deg: float
    azimuth_deg: float
    image_ref: str


class CelestialPosition(BaseModel):
    """Position of a celestial body at a specific time."""
    body: str  # Updated to str to allow both string names and enums between TS/Python
    altitude_deg: float = Field(description="Altitude above horizon in degrees")
    azimuth_deg: float = Field(description="Azimuth from north in degrees")
    right_ascension: str | None = None
    declination: str | None = None
    distance_au: float | None = None
    magnitude: float | None = None
    constellation: str | None = None


class MoonPhaseInfo(BaseModel):
    """Detailed moon phase data."""
    phase_name: str = Field(description="e.g., 'Waxing Crescent', 'Full Moon'")
    illumination_percent: float = Field(ge=0, le=100)
    age_days: float = Field(description="Days since new moon")
    moonrise: datetime | None = None
    moonset: datetime | None = None


class CelestialEvent(BaseModel):
    """Celestial event data for a specific observer location and date."""
    date: str = Field(description="ISO 8601 date (YYYY-MM-DD)")
    observer_latitude: float = Field(ge=-90, le=90)
    observer_longitude: float = Field(ge=-180, le=180)
    observer_elevation_m: float = 0
    light_pollution_status: LightPollutionLevel = LightPollutionLevel.MEDIUM
    milky_way_visibility: bool = False
    milky_way_altitude: float = 0.0
    sunrise: datetime
    sunset: datetime
    solar_noon: datetime
    day_length_hours: float
    moon: MoonPhaseInfo
    planet_positions: list[CelestialPosition] = []
    deep_sky_objects: list[DeepSkyObject] = []
    next_meteor_shower: str | None = None
    daily_trivia: str | None = None
    generated_at: datetime
    source: str


# ──────────────────────────────────────────────
# Astro-Planner Metrics
# ──────────────────────────────────────────────


class SeeingConditions(BaseModel):
    """Atmospheric seeing and transparency for astrophotography."""
    timestamp: datetime
    seeing_score: AntoniadiScale = Field(description="Antoniadi scale I-V")
    seeing_arcsec: float | None = Field(
        default=None, ge=0, description="Estimated seeing in arcseconds"
    )
    transparency_score: float = Field(
        ge=0, le=1, description="0=opaque, 1=perfectly transparent"
    )
    precipitable_water_vapor_mm: float | None = None
    jet_stream_speed_kmh: float | None = None
    cloud_layers: CloudLayers
    bortle_class: int | None = Field(
        default=None, ge=1, le=9, description="Bortle dark-sky scale"
    )
    composite_quality: float = Field(
        ge=0, le=100, description="ML-derived overall stargazing quality percentage"
    )


# ──────────────────────────────────────────────
# Space Weather
# ──────────────────────────────────────────────


class SpaceWeatherAlert(BaseModel):
    """Space weather conditions from NOAA SWPC and NASA DONKI.

    Tracks geomagnetic storms, solar flares, and aurora visibility.
    """
    timestamp: datetime
    kp_index: float = Field(ge=0, le=9, description="Planetary K-index (0-9)")
    kp_forecast_3day: list[float] = Field(
        default=[], description="3-day Kp forecast values"
    )
    cme_speed_kmps: float | None = Field(
        default=None, description="Coronal Mass Ejection speed in km/s"
    )
    solar_wind_speed_kmps: float | None = None
    aurora_probability_percent: float | None = Field(
        default=None, ge=0, le=100
    )
    solar_flare_class: str | None = Field(
        default=None, description="e.g., 'M1.5', 'X2.0'"
    )
    alert_active: bool = False
    alert_message: str | None = None
    source: str
    generated_at: datetime


# ──────────────────────────────────────────────
# CAP Alerts (Disaster Warnings)
# ──────────────────────────────────────────────


class GeoJsonPolygon(BaseModel):
    """GeoJSON polygon for alert area (WGS 84 coordinates)."""
    type: str = "Polygon"
    coordinates: list[list[list[float]]] = Field(
        description="Array of linear rings, each ring is array of [lon, lat] pairs"
    )


class AlertArea(BaseModel):
    """Geographic area affected by a CAP alert."""
    area_desc: str
    polygon: GeoJsonPolygon | None = None
    circle: str | None = Field(
        default=None, description="Circle format: 'lat,lon radius_km'"
    )
    geocode: dict[str, str] | None = None


class CAPAlert(BaseModel):
    """Common Alerting Protocol 1.2 alert object.

    Captures standard CAP fields for multi-hazard, location-based disaster warnings
    from NDMA SACHET and Google Public Alerts.
    """
    identifier: str
    sender: str
    sent: datetime
    msg_type: str = Field(description="Alert, Update, Cancel, Ack, Error")
    scope: str = "Public"
    event: str = Field(description="Type of event (e.g., 'Cyclone Warning')")
    urgency: AlertUrgency
    severity: AlertSeverity
    certainty: AlertCertainty
    headline: str | None = None
    description: str | None = None
    instruction: str | None = None
    effective: datetime | None = None
    expires: datetime | None = None
    areas: list[AlertArea] = []
    source: str
    generated_at: datetime


# ──────────────────────────────────────────────
# Bio-Meteorology & Agriculture
# ──────────────────────────────────────────────


class PollenIndex(BaseModel):
    """Pollen concentration by category."""
    grass: int = Field(ge=0, le=5, description="0=none, 5=very high")
    tree: int = Field(ge=0, le=5)
    weed: int = Field(ge=0, le=5)
    overall: int = Field(ge=0, le=5)


class CropAdvisory(BaseModel):
    """Agricultural advisory for a specific crop type."""
    crop_type: str
    growth_stage: str | None = None
    advisory_text: str
    confidence_score: float = Field(
        ge=0, le=1, description="Model confidence (0-1)"
    )
    condition_flags: list[str] = Field(
        default=[], description="e.g., ['frost_risk', 'excess_rain', 'irrigation_needed']"
    )


class BioAgriMetrics(BaseModel):
    """Bio-meteorology and agricultural metrics bundle.

    Combines AQI, pollen, UV, and soil data with crop-specific advisories.
    """
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    timestamp: datetime

    # Air Quality
    aqi_value: int = Field(ge=0, le=500, description="Air Quality Index (0-500)")
    aqi_category: str = Field(description="e.g., 'Good', 'Moderate', 'Unhealthy'")
    pm25: float | None = Field(default=None, ge=0, description="PM2.5 in µg/m³")
    pm10: float | None = Field(default=None, ge=0, description="PM10 in µg/m³")

    # Pollen
    pollen_index: PollenIndex | None = None

    # UV
    uv_index: float = Field(ge=0, description="UV Index")
    uv_category: str = Field(
        default="Moderate", description="e.g., 'Low', 'Moderate', 'High', 'Very High', 'Extreme'"
    )

    # Soil
    soil_moisture_percent: float | None = Field(default=None, ge=0, le=100)
    soil_temperature_c: float | None = None

    # Crop advisories (populated when user has saved crop preferences)
    crop_advisories: list[CropAdvisory] = []

    source: str
    generated_at: datetime


# ──────────────────────────────────────────────
# Seismic & Ocean
# ──────────────────────────────────────────────


class SeismicEvent(BaseModel):
    """A single earthquake event from USGS."""
    id: str
    magnitude: float = Field(ge=0)
    depth_km: float = Field(ge=0)
    place: str
    time: datetime
    latitude: float
    longitude: float
    distance_km: float = Field(ge=0, description="Distance from observer")
    felt: int | None = Field(default=None, description="Number of felt reports")
    tsunami: bool = False
    url: str | None = None


class OceanConditions(BaseModel):
    """Ocean data for coastal users."""
    sea_surface_temp_c: float | None = None
    wave_height_m: float | None = None
    swell_period_s: float | None = None
    ocean_current_speed_kmh: float | None = None
    is_coastal: bool = False


class AQISummary(BaseModel):
    """Compact AQI data for dashboard and earth screen."""
    aqi_value: int = Field(ge=0, le=500)
    aqi_category: str
    aqi_color: str = Field(description="Hex color for UI")
    pm25: float | None = None
    pm10: float | None = None


class SpaceWeatherAlert(BaseModel):
    """NOAA Space Weather alert."""
    kp_index: float
    category: str
    description: str
    color: str
    timestamp: datetime


# ──────────────────────────────────────────────
# BFF Screen Payloads (Backend-for-Frontend)
# ──────────────────────────────────────────────


class DashboardPayload(BaseModel):
    """Composed payload for the Dashboard screen — single API call."""
    weather: WeatherForecast
    active_alerts: list[CAPAlert] = []
    aqi: AQISummary | None = None
    celestial_events: CelestialEvent | None = None
    last_updated: datetime


class AstroPlannerPayload(BaseModel):
    """Composed payload for the Astro-Planner screen."""
    celestial: CelestialEvent
    seeing_forecast: list[SeeingConditions]
    weather: WeatherForecast
    space_weather: SpaceWeatherAlert | None = None
    last_updated: datetime


class AlertBase(BaseModel):
    """Simplified disaster alert (used for GDACS global disasters feed)."""
    event: str
    headline: str
    description: str | None = None
    severity: AlertSeverity = AlertSeverity.UNKNOWN
    effective: str | None = None
    expires: str | None = None
    instruction: str | None = None
    identifier: str


class EarthSciencePayload(BaseModel):
    """Composed payload for the Earth Science screen."""
    earthquakes: list[SeismicEvent] = []
    global_alerts: list[AlertBase] = []
    ocean: OceanConditions | None = None
    aqi: AQISummary | None = None
    uv_index: float | None = None
    uv_category: str | None = None
    last_updated: datetime


class BioAgriPayload(BaseModel):
    """Composed payload for the Bio & Agri Hub screen."""
    metrics: BioAgriMetrics
    forecast_daily: list[DailyForecast]
    last_updated: datetime

