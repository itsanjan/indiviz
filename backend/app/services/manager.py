import asyncio
import logging
import uuid

from sqlalchemy import select

from app.db import async_session
from app.models.tag import SourceType, Tag
from app.services.mock_source import run_mock_source
from app.services.mqtt_source import run_mqtt_source
from app.services.opcua_source import run_opcua_source
from app.services.stats import source_stats

logger = logging.getLogger(__name__)

_RUNNERS = {
    SourceType.mock: run_mock_source,
    SourceType.opcua: run_opcua_source,
    SourceType.mqtt: run_mqtt_source,
}


class DataSourceManager:
    """Owns one background asyncio task per tag, keyed by tag_id."""

    def __init__(self) -> None:
        self._tasks: dict[uuid.UUID, asyncio.Task] = {}

    async def start_tag(self, tag: Tag) -> None:
        await self.stop_tag(tag.id)
        runner = _RUNNERS[SourceType(tag.source_type)]
        source_stats.mark_started(tag.id)
        self._tasks[tag.id] = asyncio.create_task(self._run_safely(tag, runner))

    async def _run_safely(self, tag: Tag, runner) -> None:
        try:
            await runner(tag)
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.exception("Data source task for tag %s crashed", tag.id)
            source_stats.mark_error(tag.id, str(exc))

    async def stop_tag(self, tag_id: uuid.UUID) -> None:
        task = self._tasks.pop(tag_id, None)
        if task is not None:
            task.cancel()
            try:
                await task
            except (asyncio.CancelledError, Exception):
                pass
            source_stats.mark_stopped(tag_id)

    async def restart_tag(self, tag: Tag) -> None:
        await self.start_tag(tag)

    async def start_all(self) -> None:
        async with async_session() as session:
            result = await session.execute(select(Tag))
            tags = result.scalars().all()
        for tag in tags:
            await self.start_tag(tag)

    async def stop_all(self) -> None:
        for tag_id in list(self._tasks.keys()):
            await self.stop_tag(tag_id)


data_source_manager = DataSourceManager()
