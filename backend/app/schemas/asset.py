import uuid

from pydantic import BaseModel, ConfigDict


class AssetBase(BaseModel):
    name: str
    type: str
    parent_asset_id: uuid.UUID | None = None
    metadata_: dict = {}


class AssetCreate(AssetBase):
    pass


class AssetUpdate(BaseModel):
    name: str | None = None
    type: str | None = None
    parent_asset_id: uuid.UUID | None = None
    metadata_: dict | None = None


class AssetOut(AssetBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
