import asyncio
import math
import random
import time

from app.models.tag import Tag
from app.services.ingest import ingest_reading


async def run_mock_source(tag: Tag) -> None:
    """Generates synthetic values for a mock-source tag on an interval.

    source_config keys: min, max, interval_seconds, noise, waveform
    (waveform: "sine" | "random_walk" | "toggle")
    """
    cfg = tag.source_config or {}
    lo = float(cfg.get("min", 0))
    hi = float(cfg.get("max", 100))
    interval = float(cfg.get("interval_seconds", 2))
    noise = float(cfg.get("noise", 0.05))
    waveform = cfg.get("waveform", "sine")

    mid = (lo + hi) / 2
    amp = (hi - lo) / 2
    value = mid
    start = time.monotonic()

    while True:
        if waveform == "toggle":
            value = lo if value == hi else hi
        elif waveform == "random_walk":
            step = amp * noise * random.uniform(-1, 1)
            value = min(hi, max(lo, value + step))
        else:  # sine
            elapsed = time.monotonic() - start
            value = mid + amp * math.sin(elapsed / 10.0)
            value += amp * noise * random.uniform(-1, 1)

        await ingest_reading(tag.id, value)
        await asyncio.sleep(interval)
