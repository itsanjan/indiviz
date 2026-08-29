import asyncio
import uuid

from app.services.manager import data_source_manager


async def _create_asset(client, name="Pump A"):
    resp = await client.post("/api/assets", json={"name": name, "type": "pump", "metadata_": {}})
    assert resp.status_code == 201
    return resp.json()["id"]


async def test_tag_crud(client):
    asset_id = await _create_asset(client)

    resp = await client.post(
        "/api/tags",
        json={
            "asset_id": asset_id,
            "name": "Vibration",
            "unit": "mm/s",
            "data_type": "float",
            "source_type": "mock",
            "source_config": {"min": 0, "max": 10, "interval_seconds": 3600},
        },
    )
    assert resp.status_code == 201
    tag = resp.json()
    tag_id = tag["id"]

    assert uuid.UUID(tag_id) in data_source_manager._tasks

    resp = await client.get("/api/tags", params={"asset_id": asset_id})
    assert resp.status_code == 200
    assert any(t["id"] == tag_id for t in resp.json())

    resp = await client.delete(f"/api/tags/{tag_id}")
    assert resp.status_code == 204
    assert uuid.UUID(tag_id) not in data_source_manager._tasks


async def test_mock_source_ingests_reading(client):
    asset_id = await _create_asset(client, "Pump B")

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

    resp = await client.get("/api/readings", params={"tag_id": tag_id})
    assert resp.status_code == 200
    readings = resp.json()
    assert len(readings) > 0
    assert readings[0]["tag_id"] == tag_id
