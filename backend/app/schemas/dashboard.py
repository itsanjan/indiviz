import uuid

from pydantic import BaseModel, ConfigDict

from app.models.dashboard import WidgetType


class DashboardBase(BaseModel):
    name: str
    layout: dict = {}


class DashboardCreate(DashboardBase):
    pass


class DashboardUpdate(BaseModel):
    name: str | None = None
    layout: dict | None = None


class DashboardOut(DashboardBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID


class WidgetBase(BaseModel):
    type: WidgetType
    tag_ids: list[uuid.UUID] = []
    config: dict = {}


class WidgetCreate(WidgetBase):
    pass


class WidgetUpdate(BaseModel):
    type: WidgetType | None = None
    tag_ids: list[uuid.UUID] | None = None
    config: dict | None = None


class WidgetOut(WidgetBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    dashboard_id: uuid.UUID
