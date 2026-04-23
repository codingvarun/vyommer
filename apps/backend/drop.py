import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
import sys
import os

# Ensure we can import app modules
sys.path.insert(0, os.path.abspath("."))
from app.config import settings

async def drop():
    engine = create_async_engine(settings.database_url)
    async with engine.begin() as conn:
        await conn.execute(text("DROP TABLE IF EXISTS cap_alerts CASCADE;"))
        await conn.execute(text("DROP TABLE IF EXISTS locations CASCADE;"))
        await conn.execute(text("DROP TABLE IF EXISTS weather_forecasts CASCADE;"))
        await conn.execute(text("DROP TABLE IF EXISTS alembic_version CASCADE;"))

if __name__ == "__main__":
    asyncio.run(drop())
