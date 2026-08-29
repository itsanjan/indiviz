import datetime
import uuid

from pydantic import BaseModel


class SystemStats(BaseModel):
    process_uptime_seconds: float
    cpu_percent: float
    memory_rss_mb: float
    memory_percent: float
    num_threads: int
    asyncio_task_count: int
    python_version: str
    db_connected: bool
    websocket_connections: int


class TagSourceStats(BaseModel):
    tag_id: uuid.UUID
    tag_name: str
    asset_name: str
    source_type: str
    status: str
    message_count: int
    last_message_at: datetime.datetime | None
    seconds_since_last_message: float | None
    subscriber_count: int
    error: str | None


class SourceTypeSummary(BaseModel):
    source_type: str
    tag_count: int
    running_count: int
    error_count: int
    total_messages: int


class CommunicationStats(BaseModel):
    summary: list[SourceTypeSummary]
    tags: list[TagSourceStats]
