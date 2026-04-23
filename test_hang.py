import asyncio
from httpx import AsyncClient
from app.main import app

async def main():
    async with AsyncClient(app=app, base_url="http://test") as ac:
        response = await ac.get("/api/v1/screen/dashboard?lat=28.6139&lon=77.2090")
        print(response.status_code)
        print(response.text)

if __name__ == "__main__":
    asyncio.run(main())
