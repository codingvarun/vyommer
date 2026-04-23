from datetime import datetime
from sqlalchemy import String, DateTime, Index
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from geoalchemy2 import Geometry

from app.models.base import Base


class CAPAlertRecord(Base):
    __tablename__ = "cap_alerts"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    identifier: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    sender: Mapped[str] = mapped_column(String(255), nullable=False)
    sent: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    
    msg_type: Mapped[str] = mapped_column(String(50), nullable=False)
    scope: Mapped[str] = mapped_column(String(50), nullable=False)
    event: Mapped[str] = mapped_column(String(255), nullable=False)
    urgency: Mapped[str] = mapped_column(String(50), nullable=False)
    severity: Mapped[str] = mapped_column(String(50), nullable=False)
    certainty: Mapped[str] = mapped_column(String(50), nullable=False)
    
    headline: Mapped[str | None] = mapped_column(String, nullable=True)
    description: Mapped[str | None] = mapped_column(String, nullable=True)
    instruction: Mapped[str | None] = mapped_column(String, nullable=True)
    
    effective: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    expires: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    
    # Store complete original areas mapping just in case
    areas: Mapped[list[dict]] = mapped_column(JSONB, default=list)
    
    # PostGIS geometry for intersection queries
    # SRID 4326 is WGS 84 (standard lat/lon)
    geom = mapped_column(Geometry('MULTIPOLYGON', srid=4326, spatial_index=False), nullable=True)

    source: Mapped[str] = mapped_column(String(100), nullable=False)
    generated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)

    __table_args__ = (
        Index('idx_cap_alerts_expires', "expires"),
        Index('idx_cap_alerts_severity', "severity"),
        Index('idx_cap_alerts_geom', "geom", postgresql_using='gist'),
    )
