"""USGS Earthquake feed service — fetches recent seismic activity near observer."""

import math
import httpx
import logging
from datetime import datetime, timezone, timedelta

import schemas

logger = logging.getLogger(__name__)

USGS_FEED_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson"


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance between two points in km."""
    R = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (math.sin(dlat / 2) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2) ** 2)
    return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


async def fetch_nearby_earthquakes(
    lat: float,
    lon: float,
    radius_km: float = 500.0,
) -> list[schemas.SeismicEvent]:
    """Fetch earthquakes within radius_km of the observer from USGS GeoJSON feed."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(USGS_FEED_URL)
            resp.raise_for_status()
            data = resp.json()

        events: list[schemas.SeismicEvent] = []

        for feature in data.get("features", []):
            props = feature.get("properties", {})
            coords = feature.get("geometry", {}).get("coordinates", [0, 0, 0])

            eq_lon, eq_lat, eq_depth = coords[0], coords[1], coords[2]
            dist = _haversine_km(lat, lon, eq_lat, eq_lon)

            if dist > radius_km:
                continue

            events.append(schemas.SeismicEvent(
                id=feature.get("id", "unknown"),
                magnitude=props.get("mag", 0),
                depth_km=max(eq_depth, 0),
                place=props.get("place", "Unknown location"),
                time=datetime.fromtimestamp(props.get("time", 0) / 1000, tz=timezone.utc),
                latitude=eq_lat,
                longitude=eq_lon,
                distance_km=round(dist, 1),
                felt=props.get("felt"),
                tsunami=bool(props.get("tsunami", 0)),
                url=props.get("url"),
            ))

        # Sort by distance (closest first)
        events.sort(key=lambda e: e.distance_km)
        return events[:20]  # Cap at 20 nearest

    except Exception as e:
        logger.error(f"Failed to fetch USGS earthquake data: {e}")
        return []
