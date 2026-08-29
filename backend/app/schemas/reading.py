import datetime
import uuid

from pydantic import BaseModel, ConfigDict


class ReadingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    tag_id: uuid.UUID
    timestamp: datetime.datetime
    value: float


class ReadingLive(BaseModel):
    tag_id: uuid.UUID
    timestamp: datetime.datetime
    value: float
