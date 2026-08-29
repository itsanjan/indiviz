import asyncio
import datetime
import platform
import time

import psutil
from fastapi import APIRouter, Depends
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.asset import Asset
from app.models.tag import Tag
from app.schemas.admin import (
    CommunicationStats,
    SourceTypeSummary,
    SystemStats,
    TagSourceStats,
)
from app.services.stats import source_stats
from app.ws_manager import ws_manager

router = APIRouter(prefix="/api/admin", tags=["admin"])

_process = psutil.Process()
_process.cpu_percent(interval=None)  # prime the internal sample window
_process_start = time.monotonic()


@router.get("/system", response_model=SystemStats)
async def system_stats(db: AsyncSession = Depends(get_db)):
    db_connected = True
    try:
        await db.execute(text("SELECT 1"))
    except Exception:
        db_connected = False

    mem = _process.memory_info()
    return SystemStats(
        process_uptime_seconds=time.monotonic() - _process_start,
        cpu_percent=_process.cpu_percent(interval=None),
        memory_rss_mb=mem.rss / (1024 * 1024),
        memory_percent=_process.memory_percent(),
        num_threads=_process.num_threads(),
        asyncio_task_count=len(asyncio.all_tasks()),
        python_version=platform.python_version(),
        db_connected=db_connected,
        websocket_connections=ws_manager.connection_count(),
    )


@router.get("/sources", response_model=CommunicationStats)
async def communication_stats(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Tag, Asset.name).join(Asset, Tag.asset_id == Asset.id))
    rows = result.all()
    snapshot = source_stats.snapshot()
    now = time.time()

    tag_stats: list[TagSourceStats] = []
    for tag, asset_name in rows:
        stats = snapshot.get(tag.id)
        tag_stats.append(
            TagSourceStats(
                tag_id=tag.id,
                tag_name=tag.name,
                asset_name=asset_name,
                source_type=tag.source_type.value,
                status=stats.status if stats else "unknown",
                message_count=stats.message_count if stats else 0,
                last_message_at=(
                    None
                    if not stats or stats.last_message_at is None
                    else datetime.datetime.fromtimestamp(stats.last_message_at, tz=datetime.timezone.utc)
                ),
                seconds_since_last_message=(
                    None if not stats or stats.last_message_at is None else now - stats.last_message_at
                ),
                subscriber_count=ws_manager.subscription_count(tag.id),
                error=stats.error if stats else None,
            )
        )

    summary_by_type: dict[str, SourceTypeSummary] = {}
    for ts in tag_stats:
        entry = summary_by_type.setdefault(
            ts.source_type,
            SourceTypeSummary(source_type=ts.source_type, tag_count=0, running_count=0, error_count=0, total_messages=0),
        )
        entry.tag_count += 1
        entry.total_messages += ts.message_count
        if ts.status == "running":
            entry.running_count += 1
        elif ts.status == "error":
            entry.error_count += 1

    return CommunicationStats(summary=list(summary_by_type.values()), tags=tag_stats)
