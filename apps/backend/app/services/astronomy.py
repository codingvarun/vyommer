from datetime import datetime, timezone, timedelta
from skyfield.api import Topos, load, N, S, E, W, wgs84
from skyfield import almanac
import asyncio

import schemas

# Skyfield lazily downloads 'de421.bsp' if not present (17MB). 
# This blocks the thread on first load, so we initialize it globally.
EPH = load('de421.bsp')
EARTH = EPH['earth']
SUN = EPH['sun']
MOON = EPH['moon']
PLANETS = {
    schemas.CelestialBody.MERCURY: EPH['mercury'],
    schemas.CelestialBody.VENUS: EPH['venus'],
    schemas.CelestialBody.MARS: EPH['mars'],
    schemas.CelestialBody.JUPITER: EPH['jupiter barycenter'],
    schemas.CelestialBody.SATURN: EPH['saturn barycenter'],
    schemas.CelestialBody.URANUS: EPH['uranus barycenter'],
    schemas.CelestialBody.NEPTUNE: EPH['neptune barycenter'],
}
TS = load.timescale()

def get_moon_phase(t) -> schemas.MoonPhaseInfo:
    """Calculate the moon phase simply for current time."""
    # Skyfield almanac has fraction_illuminated
    e = EARTH.at(t)
    _, _, _, = e.observe(SUN).apparent().radec()
    # Actually, phase is angle between Sun and Moon.
    phase_angle = almanac.moon_phase(EPH, t)
    
    # Phase in degrees (0 to 360)
    # Skyfield almanac.moon_phase returns cumulative degrees or radians?
    # almanac.moon_phase returns target value in degrees 0-360
    degrees = phase_angle.degrees
    illumination = almanac.fraction_illuminated(EPH, 'moon', t)
    
    # Age in days (approximate based on phase cycle of ~29.53 days)
    age_days = (degrees / 360.0) * 29.53
    
    # Very basic phase names based on degrees
    if degrees < 22.5 or degrees >= 337.5:
        name = "New Moon"
    elif degrees < 67.5:
        name = "Waxing Crescent"
    elif degrees < 112.5:
        name = "First Quarter"
    elif degrees < 157.5:
        name = "Waxing Gibbous"
    elif degrees < 202.5:
        name = "Full Moon"
    elif degrees < 247.5:
        name = "Waning Gibbous"
    elif degrees < 292.5:
        name = "Last Quarter"
    else:
        name = "Waning Crescent"

    return schemas.MoonPhaseInfo(
        phase_name=name,
        illumination_percent=illumination * 100.0,
        age_days=age_days,
        moonrise=None, # Computed in main
        moonset=None
    )


def compute_celestial_data(lat: float, lon: float, elevation_m: float = 0.0) -> schemas.CelestialEvent:
    """Compute local astronomy metrics for the observer via Skyfield."""
    observer = wgs84.latlon(lat, lon, elevation_m)
    now = datetime.now(timezone.utc)
    t0 = TS.utc(now.year, now.month, now.day)
    t1 = TS.utc(now.year, now.month, now.day + 1)
    
    t_now = TS.from_datetime(now)
    
    # Current Positions
    obs = EARTH + observer
    astrometric = obs.at(t_now)
    
    positions = []
    for body_name, body_obj in PLANETS.items():
        alt, az, distance = astrometric.observe(body_obj).apparent().altaz()
        ra, dec, _ = astrometric.observe(body_obj).apparent().radec()
        
        positions.append(schemas.CelestialPosition(
            body=body_name,
            altitude_deg=alt.degrees,
            azimuth_deg=az.degrees,
            right_ascension=f"{ra.hours:.2f}h"
        ))

    # Sun & Moon Rise/Set requires searching the 24 hour window
    f_sun = almanac.sunrise_sunset(EPH, observer)
    t_sun, y_sun = almanac.find_discrete(t0, t1, f_sun)
    
    sunrise = None
    sunset = None
    for t_event, is_sunrise in zip(t_sun, y_sun):
        if is_sunrise:
            sunrise = t_event.utc_datetime()
        else:
            sunset = t_event.utc_datetime()
            
    # If standard logic misses them due to polar regions, mock bounds
    if sunrise is None: sunrise = now
    if sunset is None: sunset = now
        
    day_length = (sunset - sunrise).total_seconds() / 3600.0 if sunset > sunrise else 0
    solar_noon = sunrise + timedelta(hours=day_length/2)
    
    # Moon Rise/Set
    f_moon = almanac.risings_and_settings(EPH, MOON, observer)
    t_moon, y_moon = almanac.find_discrete(t0, t1, f_moon)
    
    moonrise = None
    moonset = None
    for t_event, is_rise in zip(t_moon, y_moon):
        if is_rise:
            moonrise = t_event.utc_datetime()
        else:
            moonset = t_event.utc_datetime()

    moon_info = get_moon_phase(t_now)
    moon_info.moonrise = moonrise
    moon_info.moonset = moonset

    return schemas.CelestialEvent(
        date=now.strftime("%Y-%m-%d"),
        observer_latitude=lat,
        observer_longitude=lon,
        observer_elevation_m=elevation_m,
        sunrise=sunrise,
        sunset=sunset,
        solar_noon=solar_noon,
        day_length_hours=day_length,
        moon=moon_info,
        planet_positions=positions,
        generated_at=now,
        source="skyfield-jpl-de421"
    )

async def async_compute_celestial_data(lat: float, lon: float, elevation_m: float = 0.0) -> schemas.CelestialEvent:
    """Async wrapper to prevent Skyfield blocking the FastAPI event loop during heavy lifting."""
    return await asyncio.to_thread(compute_celestial_data, lat, lon, elevation_m)
