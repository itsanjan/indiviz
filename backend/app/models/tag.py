import enum
import uuid

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base
from app.types import GUID, JSONType


class DataType(str, enum.Enum):
    float = "float"
    int = "int"
    bool = "bool"
    string = "string"


class SourceType(str, enum.Enum):
    mock = "mock"
    opcua = "opcua"
    mqtt = "mqtt"


class Tag(Base):
    __tablename__ = "tags"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=uuid.uuid4)
    asset_id: Mapped[uuid.UUID] = mapped_column(GUID, ForeignKey("assets.id"), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    unit: Mapped[str | None] = mapped_column(String(50), nullable=True)
    data_type: Mapped[DataType] = mapped_column(
        Enum(DataType, name="data_type"), nullable=False, default=DataType.float
    )
    source_type: Mapped[SourceType] = mapped_column(
        Enum(SourceType, name="source_type"), nullable=False, default=SourceType.mock
    )
    source_config: Mapped[dict] = mapped_column(JSONType, nullable=False, default=dict)

    asset: Mapped["Asset"] = relationship(back_populates="tags")
