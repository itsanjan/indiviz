import asyncio
import json
import logging

import aiomqtt

from app.config import settings
from app.models.tag import Tag
from app.services.ingest import ingest_reading

logger = logging.getLogger(__name__)


def _extract_value(payload: bytes) -> float:
    text = payload.decode().strip()
    try:
        return float(text)
    except ValueError:
        pass
    data = json.loads(text)
    return float(data["value"] if isinstance(data, dict) else data)


async def run_mqtt_source(tag: Tag) -> None:
    """Subscribes to a configured MQTT topic and ingests numeric payloads.

    source_config keys: topic, broker_host, broker_port (host/port default
    to the configured Mosquitto broker)
    """
    cfg = tag.source_config or {}
    topic = cfg["topic"]
    host = cfg.get("broker_host", settings.mqtt_broker_host)
    port = int(cfg.get("broker_port", settings.mqtt_broker_port))

    while True:
        try:
            async with aiomqtt.Client(hostname=host, port=port) as client:
                await client.subscribe(topic)
                async for message in client.messages:
                    try:
                        value = _extract_value(message.payload)
                    except (ValueError, json.JSONDecodeError, KeyError):
                        logger.warning("Unparseable MQTT payload on %s: %r", topic, message.payload)
                        continue
                    await ingest_reading(tag.id, value)
        except asyncio.CancelledError:
            raise
        except aiomqtt.MqttError:
            logger.exception("MQTT source for tag %s disconnected, retrying", tag.id)
            await asyncio.sleep(5)
