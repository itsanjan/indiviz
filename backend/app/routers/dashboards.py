import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_db
from app.models.dashboard import Dashboard, Widget
from app.schemas.dashboard import (
    DashboardCreate,
    DashboardOut,
    DashboardUpdate,
    WidgetCreate,
    WidgetOut,
    WidgetUpdate,
)

router = APIRouter(prefix="/api/dashboards", tags=["dashboards"])


@router.get("", response_model=list[DashboardOut])
async def list_dashboards(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Dashboard))
    return result.scalars().all()


@router.post("", response_model=DashboardOut, status_code=201)
async def create_dashboard(payload: DashboardCreate, db: AsyncSession = Depends(get_db)):
    dashboard = Dashboard(**payload.model_dump())
    db.add(dashboard)
    await db.commit()
    await db.refresh(dashboard)
    return dashboard


@router.get("/{dashboard_id}", response_model=DashboardOut)
async def get_dashboard(dashboard_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    dashboard = await db.get(Dashboard, dashboard_id)
    if dashboard is None:
        raise HTTPException(404, "Dashboard not found")
    return dashboard


@router.patch("/{dashboard_id}", response_model=DashboardOut)
async def update_dashboard(dashboard_id: uuid.UUID, payload: DashboardUpdate, db: AsyncSession = Depends(get_db)):
    dashboard = await db.get(Dashboard, dashboard_id)
    if dashboard is None:
        raise HTTPException(404, "Dashboard not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(dashboard, key, value)
    await db.commit()
    await db.refresh(dashboard)
    return dashboard


@router.delete("/{dashboard_id}", status_code=204)
async def delete_dashboard(dashboard_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    dashboard = await db.get(Dashboard, dashboard_id)
    if dashboard is None:
        raise HTTPException(404, "Dashboard not found")
    await db.delete(dashboard)
    await db.commit()


@router.get("/{dashboard_id}/widgets", response_model=list[WidgetOut])
async def list_widgets(dashboard_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Widget).where(Widget.dashboard_id == dashboard_id))
    return result.scalars().all()


@router.post("/{dashboard_id}/widgets", response_model=WidgetOut, status_code=201)
async def create_widget(dashboard_id: uuid.UUID, payload: WidgetCreate, db: AsyncSession = Depends(get_db)):
    data = payload.model_dump()
    data["dashboard_id"] = dashboard_id
    data["tag_ids"] = [str(t) for t in data["tag_ids"]]
    widget = Widget(**data)
    db.add(widget)
    await db.commit()
    await db.refresh(widget)
    return widget


@router.patch("/widgets/{widget_id}", response_model=WidgetOut)
async def update_widget(widget_id: uuid.UUID, payload: WidgetUpdate, db: AsyncSession = Depends(get_db)):
    widget = await db.get(Widget, widget_id)
    if widget is None:
        raise HTTPException(404, "Widget not found")
    for key, value in payload.model_dump(exclude_unset=True).items():
        if key == "tag_ids" and value is not None:
            value = [str(t) for t in value]
        setattr(widget, key, value)
    await db.commit()
    await db.refresh(widget)
    return widget


@router.delete("/widgets/{widget_id}", status_code=204)
async def delete_widget(widget_id: uuid.UUID, db: AsyncSession = Depends(get_db)):
    widget = await db.get(Widget, widget_id)
    if widget is None:
        raise HTTPException(404, "Widget not found")
    await db.delete(widget)
    await db.commit()
