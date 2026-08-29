import uuid

from fastapi import WebSocket

from app.schemas.reading import ReadingLive


class WebSocketManager:
    """Broadcasts live tag readings to connected clients.

    Clients subscribe to a set of tag_ids over their WebSocket connection;
    broadcast() fans a reading out to every connection subscribed to that tag.
    """

    def __init__(self) -> None:
        self._connections: dict[WebSocket, set[uuid.UUID]] = {}

    async def connect(self, ws: WebSocket) -> None:
        await ws.accept()
        self._connections[ws] = set()

    def disconnect(self, ws: WebSocket) -> None:
        self._connections.pop(ws, None)

    def subscribe(self, ws: WebSocket, tag_ids: list[uuid.UUID]) -> None:
        if ws in self._connections:
            self._connections[ws].update(tag_ids)

    def unsubscribe(self, ws: WebSocket, tag_ids: list[uuid.UUID]) -> None:
        if ws in self._connections:
            self._connections[ws].difference_update(tag_ids)

    def connection_count(self) -> int:
        return len(self._connections)

    def subscription_count(self, tag_id: uuid.UUID) -> int:
        return sum(1 for tag_ids in self._connections.values() if tag_id in tag_ids)

    async def broadcast(self, reading: ReadingLive) -> None:
        payload = reading.model_dump(mode="json")
        stale: list[WebSocket] = []
        for ws, tag_ids in self._connections.items():
            if reading.tag_id in tag_ids:
                try:
                    await ws.send_json(payload)
                except Exception:
                    stale.append(ws)
        for ws in stale:
            self.disconnect(ws)


ws_manager = WebSocketManager()
