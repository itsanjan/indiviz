# Indiviz v1 — Build Plan

Industrial visualization platform. Open-source stack only. Local dev via
Docker Compose, no auth, no cloud deploy config.

Status: v1 scaffold complete and fully validated, including a real
`docker compose up --build` run. Verified live: mock/OPC-UA/MQTT tags all
ingesting readings into TimescaleDB, the `/ws/tags` WebSocket streaming
live values, seeded dashboard + both diagram modes present via the API, and
asset CRUD through the REST API. Frontend serves at :5173, backend at :8000.

Two real bugs were found and fixed during this run:
- `app/seed.py` inserted `DiagramBinding` rows before `Tag` rows in the same
  flush — there's no ORM `relationship()` between them, so SQLAlchemy had no
  way to infer the insert order from the FK alone. Fixed with an explicit
  `await session.flush()` after the tags are added.
- `asyncio-mqtt` (used for the MQTT data source) is deprecated and broke
  against the installed `paho-mqtt` version (`AttributeError:
  'Client' object has no attribute 'message_retry_set'`). Replaced with its
  maintained successor, `aiomqtt`, in both `app/services/mqtt_source.py` and
  `scripts/mqtt_publisher.py`.
- `frontend/Dockerfile` was on `node:20-slim`; current `pnpm` requires
  Node ≥22.13. Bumped to `node:22-slim`.
- `WidgetCreate`/`DiagramBindingCreate` schemas required `dashboard_id`/
  `diagram_id` in the POST body, but the routers derive those from the URL
  path and the frontend never sends them — every "Add widget" / tag-binding
  click in the UI 422'd. Found by actually clicking through the dashboard
  and process-view pages in a browser, confirmed via network tab, fixed by
  dropping those fields from the `*Create` schemas (kept on `*Out` for
  responses). Verified end-to-end afterward: created a new asset + mock tag
  + dashboard widget entirely through the UI and watched it start
  live-updating.

## Stack

- Backend: FastAPI, SQLAlchemy 2.x (async), Alembic, asyncpg, Pydantic v2,
  `asyncua` (OPC-UA), `asyncio-mqtt` (MQTT), WebSockets, pytest
- DB: PostgreSQL + TimescaleDB extension (hypertable for readings)
- Frontend: React + Vite + TS, ECharts, React Flow (`@xyflow/react`),
  TanStack Query, pnpm, Vitest
- Infra: Docker Compose (frontend, backend, db, mosquitto, opcua-simulator,
  mqtt-simulator)

## Data model

- [x] Asset (id, name, type, parent_asset_id, metadata)
- [x] Tag (id, asset_id, name, unit, data_type, source_type, source_config)
- [x] TimeseriesReading (tag_id, timestamp, value) — Timescale hypertable
- [x] Dashboard (id, name, layout)
- [x] Widget (id, dashboard_id, type, tag_ids, config)
- [x] Diagram (id, name, mode: canvas|imported, background_asset_url,
      canvas_data)
- [x] DiagramBinding (diagram_id, shape_id, tag_id)

## Backend

- [x] Project scaffold (FastAPI app, config, DB session, routers dir)
- [x] SQLAlchemy models for all entities above
- [x] Alembic setup + initial migration incl. hypertable creation
- [x] Pydantic schemas (request/response) for all entities
- [x] REST CRUD: assets, tags, dashboards, widgets, diagrams, bindings
- [x] Historical readings query endpoint (tag_id + time range → points)
- [x] WebSocket endpoint for live tag value streaming
- [x] Data-source services:
  - [x] Mock generator (async task per mock tag, interval-based synthetic values)
  - [x] OPC-UA client (asyncua) subscribing to configured node IDs
  - [x] MQTT client (asyncio-mqtt) subscribing to configured topics
  - [x] Common ingestion path: write to Timescale + broadcast over WS
- [x] Seed script: demo assets/tags (one per source type), one demo
      dashboard, one canvas diagram, one imported diagram
- [x] pytest: model/API CRUD tests, mock ingestion path test (3/3 passing)

## Frontend

- [x] Vite + React + TS scaffold, routing, base layout
- [x] API client + TanStack Query hooks
- [x] WebSocket hook for live tag subscriptions
- [x] Asset/Tag management page (list/create/edit, source-type config forms)
- [x] Dashboard list page
- [x] Dashboard view/edit page (add/configure widgets: chart, gauge, KPI tile)
- [x] Process view list page
- [x] Process view page:
  - [x] Canvas editor mode (React Flow: place/drag shapes, bind tags)
  - [x] Imported-image mode (upload SVG/image, place tag-bound markers)
  - [x] Live view mode (read-only, real-time updating overlays)
- [x] Basic component smoke tests (Vitest + Testing Library, 2/2 passing)
- (No dedicated Zustand store ended up necessary — TanStack Query + local
  component state covered v1's needs.)

## Infra

- [x] Backend Dockerfile
- [x] Frontend Dockerfile
- [x] docker-compose.yml: frontend, backend, db (timescaledb image),
      mosquitto, opcua-simulator, mqtt-simulator publisher
- [x] .env.example with all configurable values
- [x] Verify `docker compose up` works clean, no manual steps — **run and
      verified** (see bugfixes noted above)

## Docs

- [x] README.md: architecture overview, run instructions, data-source
      config guide, project structure

## Definition of done

`docker compose up` from clean checkout → frontend/backend/db/mosquitto/
opcua-sim all up, no manual steps. Dashboard shows live-updating chart.
Process view shows one canvas diagram + one imported-image diagram, both
live-updating. Creating a new asset+tag (any source type) through the UI
and binding it into a widget or diagram works end-to-end.

All of the above has been verified true via a real `docker compose up --build`
run, direct API/WebSocket checks, and clicking through the actual frontend in
a browser (dashboards, both process-view diagram modes, and the full
create-asset → create-tag → add-widget flow, all confirmed live-updating).
