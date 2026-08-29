import time
import uuid
from dataclasses import dataclass, field


@dataclass
class TagStats:
    status: str = "starting"  # starting | running | error | stopped
    message_count: int = 0
    last_message_at: float | None = None
    started_at: float = field(default_factory=time.monotonic)
    error: str | None = None


class SourceStatsRegistry:
    """In-memory, process-local counters for what each tag's background task is doing.

    Not persisted — restarts (or a second backend replica) reset it. That's fine
    for v1's single-process local-dev deployment; it exists purely to give the
    admin monitoring pages something to show.
    """

    def __init__(self) -> None:
        self._stats: dict[uuid.UUID, TagStats] = {}

    def mark_started(self, tag_id: uuid.UUID) -> None:
        self._stats[tag_id] = TagStats(status="starting")

    def mark_message(self, tag_id: uuid.UUID) -> None:
        stats = self._stats.setdefault(tag_id, TagStats())
        stats.message_count += 1
        stats.last_message_at = time.time()
        stats.status = "running"
        stats.error = None

    def mark_error(self, tag_id: uuid.UUID, error: str) -> None:
        stats = self._stats.setdefault(tag_id, TagStats())
        stats.status = "error"
        stats.error = error

    def mark_stopped(self, tag_id: uuid.UUID) -> None:
        stats = self._stats.get(tag_id)
        if stats is not None:
            stats.status = "stopped"

    def snapshot(self) -> dict[uuid.UUID, TagStats]:
        return dict(self._stats)


source_stats = SourceStatsRegistry()
