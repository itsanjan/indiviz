import asyncio
import logging

from asyncua import Client

from app.config import settings
from app.models.tag import Tag
from app.services.ingest import ingest_reading

logger = logging.getLogger(__name__)


class _SubHandler:
    def __init__(self, tag_id):
        self.tag_id = tag_id

    def datachange_notification(self, node, val, data):
        asyncio.create_task(ingest_reading(self.tag_id, float(val)))


async def run_opcua_source(tag: Tag) -> None:
    """Subscribes to a configured OPC-UA node and ingests value changes.

    source_config keys: endpoint_url (defaults to the bundled simulator),
    node_id (e.g. "ns=2;i=2")
    """
    cfg = tag.source_config or {}
    endpoint_url = cfg.get("endpoint_url", settings.opcua_simulator_url)
    node_id = cfg["node_id"]

    while True:
        try:
            async with Client(url=endpoint_url) as client:
                node = client.get_node(node_id)
                handler = _SubHandler(tag.id)
                sub = await client.create_subscription(500, handler)
                await sub.subscribe_data_change(node)
                while True:
                    await asyncio.sleep(3600)
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("OPC-UA source for tag %s disconnected, retrying", tag.id)
            await asyncio.sleep(5)
