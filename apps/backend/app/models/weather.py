from datetime import datetime
from sqlalchemy import String, Float, DateTime, ForeignKey, Index
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class WeatherForecastRecord(Base):
    __tablename__ = "weather_forecasts"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    location_id: Mapped[int] = mapped_column(ForeignKey("locations.id"), nullable=False, index=True)
    
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    source: Mapped[str] = mapped_column(String(100), nullable=False)
    
    # Store complete Pydantic models as JSONB for flexible querying and storage
    hourly: Mapped[list[dict]] = mapped_column(JSONB, nullable=False)
    daily: Mapped[list[dict]] = mapped_column(JSONB, nullable=False)

    __table_args__ = (
        Index('idx_weather_location_generated', "location_id", "generated_at"),
    )
