import asyncio
from app.services.aqi import fetch_aqi

async def main():
    res = await fetch_aqi(28.6, 77.2)
    print("AQI Result:", res)

asyncio.run(main())
