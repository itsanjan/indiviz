---
name: demo
description: Tour the running Indiviz app in a browser and showcase its features (dashboards, process views, live data, asset/tag management) with screenshots and a short narrated walkthrough. Use when the user asks to "demo the app", "show off Indiviz", or "walk through the platform".
---

# Indiviz demo walkthrough

Give the user a guided tour of the running Indiviz frontend using browser
automation. This is a showcase, not a test — narrate what's on screen and
call out that values are updating live, but don't dig into edge cases or
error handling here (that's what `/code-review` or manual QA is for).

## Prerequisites

The app must already be running via Docker Compose (`docker compose up` from
the repo root) with the frontend reachable at `http://localhost:5173` and the
backend at `http://localhost:8000`. If either isn't reachable when you start,
tell the user and offer to run `docker compose up -d` first — don't silently
start the stack yourself without saying so.

## How to run the tour

Use the `claude-in-chrome` skill/tools for all browser interaction (load the
core tool set with one `ToolSearch` call, per its own instructions, before
navigating). For each stop below: navigate, wait briefly for live data to
populate, take a screenshot, and give a one- or two-sentence narration in
your reply — don't just dump screenshots with no commentary.

1. **Dashboards list** (`/`) — show the seeded "Plant Overview" dashboard in
   the list. Mention this is where configurable widgets bound to tag data
   live.
2. **Dashboard view** (open "Plant Overview") — screenshot the chart, gauge,
   and KPI widgets. Wait 2-3 seconds and screenshot again (or just zoom in)
   to show the values have moved, proving the WebSocket live-update path
   works. Point out these three widgets are driven by three different data
   sources under the hood (mock, OPC-UA, MQTT) even though they look the
   same to the user.
3. **Process Views list** (`/process-views`) — show both seeded diagrams:
   one canvas-mode, one imported-image mode.
4. **Canvas diagram** — open the canvas-mode process view. Screenshot the
   shapes with their live tag values and the connecting edge. Optionally
   click "Edit diagram" to show the shape/tag-binding controls exist, then
   switch back to live view — don't actually add or rearrange shapes unless
   the user asks.
5. **Imported diagram** — open the imported-image process view. Screenshot
   it, noting the live-bound marker. If no background image has been
   uploaded yet, say so plainly rather than implying it's broken.
6. **Assets & Tags** (`/assets`) — screenshot the assets and tags tables.
   Point out the per-tag `source_type` column (mock/opcua/mqtt) as the thing
   that makes each tag's live value possible.

## Wrapping up

End with a short summary (3-5 sentences) of what was shown, not a restated
checklist. If you took screenshots worth sharing as files rather than just
inline in the conversation, use `SendUserFile` for the best 2-3 shots rather
than everything captured — pick ones that best show live data moving
(e.g. the dashboard and the canvas diagram).

Close any browser tabs you opened for the tour before finishing, per the
`claude-in-chrome` tool's cleanup guidance.
