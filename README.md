# Indiviz

Indiviz is an industrial visualization platform. It helps teams see,
understand, and act on industrial data — from plant operations to process
and equipment views.

Two pillars, plus a v2 3D view:

- **Dashboards** — configurable widgets (charts, gauges, KPI tiles) bound to
  live and historical tag data.
- **Process views** — visual diagrams of plant/equipment with live tag
  values overlaid. Three authoring modes are supported: a built-in canvas
  editor (drag/drop shapes), static SVG/image import with a tag-binding
  marker overlay, and (v2) a 3D scene where devices are rendered as
  procedurally generated Gaussian splats whose color/glow track live tag
  values in real time.
- **3D View** — a dedicated top-level page listing the Gaussian-splat scenes
  from Process Views, for quickly jumping into the 3D live view.

Every dashboard widget and process-view shape/marker carries a small
**source badge** (Mock / OPC-UA / MQTT, with a live/waiting dot) so it's
always clear which data source is behind a value.

No authentication (single-user, local-dev tool). Everything runs locally via
Docker Compose. Every component is open source.

## Architecture

```
frontend/   React + Vite + TypeScript — dashboards, process views, asset/tag admin
backend/    FastAPI (Python) — REST API, WebSocket live stream, data-source services
infra/      Local-dev service config (Mosquitto)
```

**Data flow**: each `Tag` picks a `source_type` — `mock`, `opcua`, or
`mqtt`. The backend runs one background asyncio task per tag that produces
values (mock generator) or subscribes to an external source (OPC-UA node,
MQTT topic). Every value is written to TimescaleDB and broadcast over a
WebSocket to any frontend client subscribed to that tag, so dashboard
widgets and process-view overlays update live.

### Stack

- **Backend**: FastAPI, SQLAlchemy 2 (async) + Alembic, asyncpg,
  [`asyncua`](https://github.com/FreeOpcUa/opcua-asyncio) (OPC-UA client),
  [`aiomqtt`](https://github.com/empicano/aiomqtt) (MQTT client), `psutil`
  (admin process stats)
- **Database**: PostgreSQL + [TimescaleDB](https://www.timescale.com/)
  (hypertable for time-series readings)
- **Frontend**: React, Vite, TypeScript, [ECharts](https://echarts.apache.org/)
  (charts/gauges), [React Flow](https://reactflow.dev/) (canvas diagram
  editor), [three.js](https://threejs.org/) (procedural Gaussian-splat 3D
  view), TanStack Query, Zustand
- **Simulators** (for demoing real protocols without hardware): a small
  `asyncua`-based OPC-UA server and an MQTT publisher script, plus an
  [Eclipse Mosquitto](https://mosquitto.org/) broker

## Running locally

Requires Docker and Docker Compose.

```bash
cp .env.example .env   # defaults work out of the box, edit if needed
docker compose up --build
```

This brings up: `db` (TimescaleDB), `mosquitto`, `opcua-simulator`,
`mqtt-simulator`, `backend` (runs migrations + seeds demo data on startup),
and `frontend`.

- Frontend: http://localhost:5173
- Backend API: http://localhost:8000 (docs at `/docs`)

The backend seeds demo data on first run: three assets/tags (one per source
type), a "Plant Overview" dashboard, and three process views — one canvas
diagram, one imported-image diagram, and one 3D Gaussian-splat scene — so
the app is populated immediately.

## Configuring a tag's data source

Each tag's `source_config` depends on its `source_type`:

- **mock**: `{"min": 0, "max": 100, "interval_seconds": 2, "noise": 0.05, "waveform": "sine"}`
  (`waveform` is `sine` | `random_walk` | `toggle`)
- **opcua**: `{"node_id": "ns=2;i=2", "endpoint_url": "opc.tcp://..."}`
  (`endpoint_url` defaults to the bundled simulator)
- **mqtt**: `{"topic": "indiviz/demo/pressure"}`
  (broker host/port default to the bundled Mosquitto instance)

These can be set through the Assets & Tags page in the UI.

## Admin monitoring

Two extra pages — **System Monitor** and **Communication Monitor** — expose
what's happening under the hood: backend process stats (CPU/memory/thread
and asyncio-task counts, DB connectivity, WebSocket client count) and
per-tag data-source status (running/error, message counts, freshness,
subscriber counts, plus a live streaming log of raw MQTT/OPC-UA messages).

They're hidden by default behind an **Admin mode** checkbox in the sidebar
footer. This is a client-side visibility toggle only (persisted per-browser
via localStorage) — since Indiviz has no authentication in v1, it does not
restrict access, it just keeps these ops/debug pages out of the way during
normal use.

## Development without Docker

Backend:

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
# point DATABASE_URL at a local Postgres+TimescaleDB instance, then:
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
pytest
```

Frontend:

```bash
cd frontend
pnpm install
pnpm dev
```

## Project structure

```
backend/
  app/
    models/       SQLAlchemy models (Asset, Tag, TimeseriesReading, Dashboard,
                   Widget, Diagram, DiagramBinding)
    schemas/       Pydantic request/response schemas (incl. admin/system stats)
    routers/       REST + WebSocket endpoints (incl. admin.py)
    services/       Data-source runners (mock/opcua/mqtt) + ingestion + manager
                    + stats.py (per-tag message/status counters)
    seed.py         Demo data
  alembic/          Migrations (incl. TimescaleDB hypertable setup)
  scripts/          OPC-UA simulator server, MQTT publisher
  tests/            pytest suite (CRUD, mock ingestion path, admin endpoints)
frontend/
  src/
    api/            REST client, TanStack Query hooks, types
    hooks/           WebSocket live-tag subscription + admin hooks
                     (useBackendStatus, useLiveMessageFeed)
    components/      Layout, dashboard widgets (incl. SourceBadge),
                     splat/ (3D Gaussian-splat scene)
    pages/           Dashboards, process views (canvas + imported + 3D splat),
                     asset/tag admin, admin monitoring pages
    store/           Zustand store (admin-mode toggle)
infra/
  mosquitto/          Local Mosquitto broker config
```

## Non-goals for v1

Authentication, cloud deployment manifests, alerting/notifications,
historical data export/reporting, and real hardware/PLC integration beyond
the bundled OPC-UA/MQTT simulators are explicitly out of scope — see
`TODO.md` for the full build plan and status.
