import uuid

from pydantic import BaseModel, ConfigDict

from app.models.tag import DataType, SourceType


class TagBase(BaseModel):
    asset_id: uuid.UUID
    name: str
    unit: str | None = None
    data_type: DataType = DataType.float
    source_type: SourceType = SourceType.mock
    source_config: dict = {}


class TagCreate(TagBase):
    pass


class TagUpdate(BaseModel):
    name: str | None = None
    unit: str | None = None
    data_type: DataType | None = None
    source_type: SourceType | None = None
    source_config: dict | None = None


class TagOut(TagBase):
    model_config = ConfigDict(from_attributes=True)
    id: uuid.UUID
