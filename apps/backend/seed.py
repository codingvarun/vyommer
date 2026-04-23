import asyncio
from app.database import async_session
from app.models.location import Location

async def seed():
    async with async_session() as db:
        # Seed New Delhi
        delhi = Location(name="New Delhi", latitude=28.6139, longitude=77.2090)
        db.add(delhi)
        await db.commit()
        print("Location seeded: New Delhi (28.6139, 77.2090)")

if __name__ == "__main__":
    asyncio.run(seed())
