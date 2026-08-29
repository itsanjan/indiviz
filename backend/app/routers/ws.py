import uuid

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.ws_manager import ws_manager

router = APIRouter(tags=["ws"])


@router.websocket("/ws/tags")
async def tags_ws(websocket: WebSocket):
    """Live tag value stream.

    Client protocol (JSON messages):
      {"action": "subscribe", "tag_ids": ["<uuid>", ...]}
      {"action": "unsubscribe", "tag_ids": ["<uuid>", ...]}
    Server pushes: {"tag_id": ..., "timestamp": ..., "value": ...}
    """
    await ws_manager.connect(websocket)
    try:
        while True:
            msg = await websocket.receive_json()
            action = msg.get("action")
            tag_ids = [uuid.UUID(t) for t in msg.get("tag_ids", [])]
            if action == "subscribe":
                ws_manager.subscribe(websocket, tag_ids)
            elif action == "unsubscribe":
                ws_manager.unsubscribe(websocket, tag_ids)
    except WebSocketDisconnect:
        ws_manager.disconnect(websocket)
