"""Space weather service — fetches Kp-index from NOAA SWPC."""

import httpx
import logging
from datetime import datetime, timezone
import schemas

logger = logging.getLogger(__name__)

# NOAA SWPC 3-day Kp index forecast
# Returns a JSON array of [time_tag, kp_value]
NOAA_KP_URL = "https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json"

def _classify_kp(kp: float) -> tuple[str, str, str]:
    """Return (category, description, hex_color) for a given Kp index."""
    if kp <= 3:
        return "Quiet", "Excellent conditions for deep sky observation.", "#22c55e"
    elif kp <= 4:
        return "Unsettled", "Minor geomagnetic activity. Aurora possible at high latitudes.", "#eab308"
    elif kp <= 5:
        return "Minor Storm", "G1 geomagnetic storm. Aurora visible at mid-to-high latitudes.", "#f97316"
    elif kp <= 6:
        return "Moderate Storm", "G2 geomagnetic storm.", "#ef4444"
    elif kp <= 7:
        return "Strong Storm", "G3 geomagnetic storm.", "#dc2626"
    else:
        return "Severe Storm", "G4/G5 geomagnetic storm. Aurora may be visible at lower latitudes.", "#7f1d1d"

async def fetch_space_weather() -> schemas.SpaceWeatherAlert | None:
    """Fetch current/forecasted Kp-index from NOAA."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(NOAA_KP_URL)
            resp.raise_for_status()
            data = resp.json()
            
        # The data format is a list of lists:
        # [["time_tag", "kp"], ["2026-04-22 00:00:00", "2.33"], ...]
        
        if not data or len(data) < 2:
            return None
            
        # Get the most recent forecast (or the current active one)
        # We'll just grab the first valid entry after the header, which is roughly 'now'
        # In a real app we'd parse timestamps and find the one closest to current time
        
        now = datetime.now(timezone.utc)
        current_kp = 0.0
        
        # Simple parsing logic
        for entry in data[1:]:
            try:
                time_str = entry[0]
                kp_val = float(entry[1])
                dt = datetime.strptime(time_str, "%Y-%m-%d %H:%M:%S").replace(tzinfo=timezone.utc)
                if dt >= now:
                    current_kp = kp_val
                    break
            except Exception:
                continue
                
        # If we didn't find a future one, just use the last one
        if current_kp == 0.0 and len(data) > 1:
             current_kp = float(data[-1][1])

        category, description, color = _classify_kp(current_kp)
        
        return schemas.SpaceWeatherAlert(
            kp_index=current_kp,
            category=category,
            description=description,
            color=color,
            timestamp=now
        )
    except Exception as e:
        logger.error(f"Failed to fetch NOAA space weather: {e}")
        return None
