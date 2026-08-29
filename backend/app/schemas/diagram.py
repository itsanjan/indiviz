import uuid

from pydantic import BaseModel, ConfigDict

from app.models.diagram import DiagramMode


class DiagramBase(BaseModel):
    name: str
    mode: DiagramMode
    background_asset_url: str | None = None
    canvas_data: dict = {}


class DiagramCreate(DiagramBase):
    pass


class DiagramUpdate(BaseModel):
    name: str | None = None
    background_asset_url: str | None = None
    canvas_data: dict | None = None


class DiagramOut(DiagramBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID


class DiagramBindingBase(BaseModel):
    shape_id: str
    tag_id: uuid.UUID


class DiagramBindingCreate(DiagramBindingBase):
    pass


class DiagramBindingOut(DiagramBindingBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
    diagram_id: uuid.UUID
