import asyncio


async def _create_asset(client, name="Pump A"):
    resp = await client.post("/api/assets", json={"name": name, "type": "pump", "metadata_": {}})
    assert resp.status_code == 201
    return resp.json()["id"]


async def test_system_stats(client):
    resp = await client.get("/api/admin/system")
    assert resp.status_code == 200
    body = resp.json()
    assert body["db_connected"] is True
    assert body["cpu_percent"] >= 0
    assert body["websocket_connections"] == 0


async def test_communication_stats_reflects_running_mock_source(client):
    asset_id = await _create_asset(client, "Pump C")
    resp = await client.post(
        "/api/tags",
        json={
            "asset_id": asset_id,
            "name": "Vibration",
            "source_type": "mock",
            "source_config": {"min": 0, "max": 10, "interval_seconds": 0.05},
        },
    )
    tag_id = resp.json()["id"]

    await asyncio.sleep(0.3)

    resp = await client.get("/api/admin/sources")
    assert resp.status_code == 200
    body = resp.json()

    tag_stats = next(t for t in body["tags"] if t["tag_id"] == tag_id)
    assert tag_stats["source_type"] == "mock"
    assert tag_stats["status"] == "running"
    assert tag_stats["message_count"] > 0

    mock_summary = next(s for s in body["summary"] if s["source_type"] == "mock")
    assert mock_summary["running_count"] >= 1
