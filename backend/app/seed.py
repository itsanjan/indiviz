"""Populates the database with demo data on first run: assets/tags covering
all three source types, one dashboard, and one diagram of each mode
(canvas, imported, splat).

Run with: python -m app.seed
Safe to run multiple times — it's a no-op if any assets already exist.
"""
import asyncio
import uuid

from sqlalchemy import select

from app.db import async_session
from app.models.asset import Asset
from app.models.dashboard import Dashboard, Widget, WidgetType
from app.models.diagram import Diagram, DiagramBinding, DiagramMode
from app.models.tag import DataType, SourceType, Tag


async def seed() -> None:
    async with async_session() as session:
        existing = await session.execute(select(Asset).limit(1))
        if existing.scalars().first() is not None:
            print("Seed data already present, skipping.")
            return

        pump = Asset(id=uuid.uuid4(), name="Pump 101", type="pump", metadata_={})
        tank = Asset(id=uuid.uuid4(), name="Tank 12", type="tank", metadata_={})
        line = Asset(id=uuid.uuid4(), name="Feed Line", type="pipe", metadata_={})
        session.add_all([pump, tank, line])

        mock_tag = Tag(
            id=uuid.uuid4(),
            asset_id=pump.id,
            name="Vibration",
            unit="mm/s",
            data_type=DataType.float,
            source_type=SourceType.mock,
            source_config={"min": 0, "max": 12, "interval_seconds": 2, "noise": 0.1, "waveform": "sine"},
        )
        opcua_tag = Tag(
            id=uuid.uuid4(),
            asset_id=tank.id,
            name="Temperature",
            unit="°C",
            data_type=DataType.float,
            source_type=SourceType.opcua,
            source_config={"node_id": "ns=2;i=2"},
        )
        mqtt_tag = Tag(
            id=uuid.uuid4(),
            asset_id=line.id,
            name="Pressure",
            unit="bar",
            data_type=DataType.float,
            source_type=SourceType.mqtt,
            source_config={"topic": "indiviz/demo/pressure"},
        )
        session.add_all([mock_tag, opcua_tag, mqtt_tag])
        # Flush now: DiagramBinding has no ORM relationship to Tag, so the
        # unit-of-work can't infer that it depends on these rows and won't
        # otherwise order the inserts correctly.
        await session.flush()

        dashboard = Dashboard(
            id=uuid.uuid4(),
            name="Plant Overview",
            layout={"columns": 3},
        )
        session.add(dashboard)
        session.add_all(
            [
                Widget(
                    id=uuid.uuid4(),
                    dashboard_id=dashboard.id,
                    type=WidgetType.chart,
                    tag_ids=[str(mock_tag.id)],
                    config={"title": "Pump 101 Vibration", "time_range_minutes": 30},
                ),
                Widget(
                    id=uuid.uuid4(),
                    dashboard_id=dashboard.id,
                    type=WidgetType.gauge,
                    tag_ids=[str(opcua_tag.id)],
                    config={"title": "Tank 12 Temperature", "min": 0, "max": 150},
                ),
                Widget(
                    id=uuid.uuid4(),
                    dashboard_id=dashboard.id,
                    type=WidgetType.kpi,
                    tag_ids=[str(mqtt_tag.id)],
                    config={"title": "Feed Line Pressure"},
                ),
            ]
        )

        canvas_diagram = Diagram(
            id=uuid.uuid4(),
            name="Pump Skid (canvas)",
            mode=DiagramMode.canvas,
            canvas_data={
                "nodes": [
                    {"id": "pump-shape", "type": "rect", "x": 100, "y": 100, "label": "Pump 101"},
                    {"id": "tank-shape", "type": "circle", "x": 300, "y": 100, "label": "Tank 12"},
                ],
                "edges": [{"id": "pipe-1", "source": "pump-shape", "target": "tank-shape"}],
            },
        )
        imported_diagram = Diagram(
            id=uuid.uuid4(),
            name="Feed Line P&ID (imported)",
            mode=DiagramMode.imported,
            background_asset_url=None,
            canvas_data={"markers": [{"id": "pressure-marker", "x": 220, "y": 140}]},
        )
        splat_diagram = Diagram(
            id=uuid.uuid4(),
            name="Pump Skid (3D splat)",
            mode=DiagramMode.splat,
            canvas_data={
                "devices": [
                    {"id": "splat-pump", "type": "pump", "label": "Pump 101", "position": [-2.2, 0, 0], "color": "#3b82f6"},
                    {"id": "splat-tank", "type": "tank", "label": "Tank 12", "position": [0, 0, 0], "color": "#22c55e"},
                    {"id": "splat-line", "type": "pipe", "label": "Feed Line", "position": [2.2, 0, 0], "color": "#f59e0b"},
                ]
            },
        )
        session.add_all([canvas_diagram, imported_diagram, splat_diagram])

        session.add_all(
            [
                DiagramBinding(id=uuid.uuid4(), diagram_id=canvas_diagram.id, shape_id="pump-shape", tag_id=mock_tag.id),
                DiagramBinding(id=uuid.uuid4(), diagram_id=canvas_diagram.id, shape_id="tank-shape", tag_id=opcua_tag.id),
                DiagramBinding(id=uuid.uuid4(), diagram_id=imported_diagram.id, shape_id="pressure-marker", tag_id=mqtt_tag.id),
                DiagramBinding(id=uuid.uuid4(), diagram_id=splat_diagram.id, shape_id="splat-pump", tag_id=mock_tag.id),
                DiagramBinding(id=uuid.uuid4(), diagram_id=splat_diagram.id, shape_id="splat-tank", tag_id=opcua_tag.id),
                DiagramBinding(id=uuid.uuid4(), diagram_id=splat_diagram.id, shape_id="splat-line", tag_id=mqtt_tag.id),
            ]
        )

        await session.commit()
        print("Seed data created.")


if __name__ == "__main__":
    asyncio.run(seed())
