import datetime
import uuid

from app.db import async_session
from app.models.reading import TimeseriesReading
from app.schemas.reading import ReadingLive
from app.services.stats import source_stats
from app.ws_manager import ws_manager


async def ingest_reading(tag_id: uuid.UUID, value: float, timestamp: datetime.datetime | None = None) -> None:
    """Common ingestion path for all data sources: persist + broadcast live."""
    ts = timestamp or datetime.datetime.now(datetime.timezone.utc)

    async with async_session() as session:
        session.add(TimeseriesReading(tag_id=tag_id, timestamp=ts, value=value))
        await session.commit()

    source_stats.mark_message(tag_id)
    await ws_manager.broadcast(ReadingLive(tag_id=tag_id, timestamp=ts, value=value))
