import asyncio
import logging
from app.database import async_session
from app.models.location import Location
from app.worker.tasks.weather_ingest import _ingest_weather_async

logging.basicConfig(level=logging.INFO)

async def test_setup():
    print("1. Seeding database with New Delhi...")
    async with async_session() as db:
        # Seed New Delhi natively
        delhi = Location(name="New Delhi", latitude=28.6139, longitude=77.2090)
        db.add(delhi)
        await db.commit()
    print("✅ Location seeded!")

    print("2. Forcing weather worker to run out-of-schedule...")
    # By running the async inner function directly, we skip the Celery broker entirely and force an immediate test ingestion!
    await _ingest_weather_async()
    print("✅ Weather fetched from Open-Meteo and Cached!")

    print("\n--------------------------------")
    print("🎉 Environment ready! Open your browser or run this curl command in a new terminal:")
    print("curl -s \"http://localhost:8000/api/v1/screen/dashboard?lat=28.6139&lon=77.2090\"")

if __name__ == "__main__":
    asyncio.run(test_setup())
