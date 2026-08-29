import datetime
import uuid

from sqlalchemy import DateTime, Float, ForeignKey, PrimaryKeyConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base
from app.types import GUID


class TimeseriesReading(Base):
    """Stored as a TimescaleDB hypertable partitioned on `timestamp`.

    No surrogate primary key: the hypertable is keyed on (tag_id, timestamp)
    so Timescale can partition/compress on the time column.
    """

    __tablename__ = "timeseries_readings"
    __table_args__ = (PrimaryKeyConstraint("tag_id", "timestamp"),)

    tag_id: Mapped[uuid.UUID] = mapped_column(GUID, ForeignKey("tags.id"), nullable=False)
    timestamp: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    value: Mapped[float] = mapped_column(Float, nullable=False)
