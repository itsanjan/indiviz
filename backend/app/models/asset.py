import uuid

from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base
from app.types import GUID, JSONType


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[str] = mapped_column(String(100), nullable=False)
    parent_asset_id: Mapped[uuid.UUID | None] = mapped_column(
        GUID, ForeignKey("assets.id"), nullable=True
    )
    metadata_: Mapped[dict] = mapped_column(
        "metadata", JSONType, nullable=False, default=dict
    )

    tags: Mapped[list["Tag"]] = relationship(back_populates="asset", cascade="all, delete-orphan")
