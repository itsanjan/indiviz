# Indiviz — Build Plan

Industrial visualization platform. Open-source stack only. Local dev via
Docker Compose, no auth, no cloud deploy config.

Status: `v1` (scaffold + light theme/source badges/admin monitoring) and
`v2` (3D Gaussian-splat process view) both tagged and fully validated,
including real `docker compose up --build` runs. Verified live: mock/OPC-UA/
MQTT tags all ingesting readings into TimescaleDB, the `/ws/tags` WebSocket
streaming live values, all three process-view diagram modes present via the
API, and asset CRUD through the REST API. Frontend serves at :5173, backend
at :8000.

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
- [x] Diagram (id, name, mode: canvas|imported|splat, background_asset_url,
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
- [x] Zustand store (`store/adminStore.ts`) for the client-side admin-mode
      toggle, persisted to localStorage — the one place it ended up genuinely
      useful; everything else still runs on TanStack Query + local state.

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

## v1.1 — Light theme, source badges & admin monitoring

UI polish plus a set of admin-only pages for seeing what's actually
happening under the hood (which data source is behind a value, whether a
tag is live or still waiting, basic process/broker health). Tagged as part
of `v1`.

- [x] Flipped the frontend from its original dark theme to a light theme to
      match the design wireframes (`index.css`, `Layout`, widget and
      process-view styles) — fixed two contrast bugs the flip exposed
      (white-on-white active nav text, canvas/marker shapes blending into
      the lightened canvas background)
- [x] Sidebar branding: denim accent swatch + tagline ("See your plant,
      live."), and a footer with a real backend-connectivity indicator
      (`useBackendStatus`, polling `/api/health`) plus version/run-mode
- [x] `SourceBadge` component — small pill showing a tag's `source_type`
      (Mock/OPC-UA/MQTT) and a live/waiting dot — added to dashboard widget
      cards, and via an `inline` variant to process-view canvas shapes and
      imported-image markers
- [x] Backend admin instrumentation (`app/services/stats.py`): per-tag
      message counters and status, wired into the data-source manager and
      the common ingest path; `ws_manager` gained connection/subscription
      counts
- [x] Two new endpoints, `/api/admin/system` (CPU/memory/threads/asyncio
      task count via `psutil`, DB connectivity, WS client count) and
      `/api/admin/sources` (per-tag + per-source-type status, message
      counts, freshness, subscriber counts) — `backend/tests/test_admin.py`
- [x] Two admin-only frontend pages, **System Monitor** and **Communication
      Monitor**, gated behind a client-side "Admin mode" toggle
      (`store/adminStore.ts`, Zustand + localStorage) — Indiviz has no auth
      in v1, so this is a visibility toggle, not access control; the pages
      also self-gate on direct URL access, not just the nav
- [x] Live MQTT/OPC-UA message-feed panels on Communication Monitor
      (`useLiveMessageFeed`) — a rolling log of raw messages (topic/node id
      + value), reusing the existing `/ws/tags` broadcast, no backend
      changes needed
- [x] Verified live against the running Docker stack: real CPU/memory
      numbers, real per-tag running/error status and message counts, both
      live feeds streaming, admin toggle correctly gating both nav and page
      content

## v2 — 3D Gaussian-splat device view

Adds a third process-view mode: devices rendered as procedurally generated
Gaussian splats (synthetic point clouds — no photogrammetry/capture pipeline
involved) whose color and glow track each device's live tag value in real
time. Baseline tag was `v1`.

- [x] `DiagramMode` gains a `splat` value (model, schema, Postgres enum
      migration `0002_splat_diagram_mode.py`)
- [x] `splatGenerator.ts` — deterministic procedural point-cloud generator
      per device type (tank/pump/pipe/box), no external assets
- [x] `GaussianSplatScene.tsx` — Three.js (`three`, MIT-licensed) renderer:
      custom GLSL shader for soft radial-gaussian point sprites, orbit/zoom
      camera, per-device glow uniform driven by normalized live tag value
      (cool → hot color ramp), floating HTML labels re-projected from 3D
      each frame showing value + unit + source badge
- [x] `SplatDiagramView.tsx` — editing mode (add device, bind tag) + live
      view, following the same binding/tag pattern as canvas/imported modes
- [x] Wired into `ProcessViewPage` (third mode branch) and
      `ProcessViewListPage` (mode dropdown option)
- [x] New top-level **3D View** nav entry + `SplatViewListPage.tsx` listing
      splat-mode diagrams specifically
- [x] Seed data: one demo splat diagram ("Pump Skid (3D splat)") binding
      the existing Pump 101 / Tank 12 / Feed Line tags
- [x] Backend tests still pass (5/5); frontend `tsc -b && vite build` and
      `vitest run` both clean
- [x] Verified live in the running Docker stack via browser: color/glow
      shifts in real time as tag values change (Tank 12 went green→red as
      its live reading crossed the normalization range), orbit drag works,
      floating labels track the rotated camera correctly, zero console
      errors

Known limitation: normalization for glow falls back to an assumed 0–100
range when a tag's `source_config` has no explicit `min`/`max` (only the
seeded `mock` tag sets one) — fine for the demo, worth surfacing as a
per-tag setting if this becomes a real feature rather than a v2 showcase.
