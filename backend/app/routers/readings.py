import datetime
import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.reading import TimeseriesReading
from app.schemas.reading import ReadingOut

router = APIRouter(prefix="/api/readings", tags=["readings"])


@router.get("", response_model=list[ReadingOut])
async def get_readings(
    tag_id: uuid.UUID,
    start: datetime.datetime | None = Query(None),
    end: datetime.datetime | None = Query(None),
    limit: int = Query(1000, le=10000),
    db: AsyncSession = Depends(get_db),
):
    stmt = select(TimeseriesReading).where(TimeseriesReading.tag_id == tag_id)
    if start is not None:
        stmt = stmt.where(TimeseriesReading.timestamp >= start)
    if end is not None:
        stmt = stmt.where(TimeseriesReading.timestamp <= end)
    stmt = stmt.order_by(TimeseriesReading.timestamp.desc()).limit(limit)
    result = await db.execute(stmt)
    readings = list(result.scalars().all())
    readings.reverse()
    return readings
