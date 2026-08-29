async def test_asset_crud(client):
    resp = await client.post("/api/assets", json={"name": "Pump A", "type": "pump", "metadata_": {}})
    assert resp.status_code == 201
    asset = resp.json()
    asset_id = asset["id"]

    resp = await client.get("/api/assets")
    assert resp.status_code == 200
    assert any(a["id"] == asset_id for a in resp.json())

    resp = await client.get(f"/api/assets/{asset_id}")
    assert resp.status_code == 200
    assert resp.json()["name"] == "Pump A"

    resp = await client.patch(f"/api/assets/{asset_id}", json={"name": "Pump A1"})
    assert resp.status_code == 200
    assert resp.json()["name"] == "Pump A1"

    resp = await client.delete(f"/api/assets/{asset_id}")
    assert resp.status_code == 204

    resp = await client.get(f"/api/assets/{asset_id}")
    assert resp.status_code == 404
