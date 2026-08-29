import enum
import uuid

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base
from app.types import GUID, JSONType


class DiagramMode(str, enum.Enum):
    canvas = "canvas"
    imported = "imported"
    splat = "splat"


class Diagram(Base):
    __tablename__ = "diagrams"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    mode: Mapped[DiagramMode] = mapped_column(Enum(DiagramMode, name="diagram_mode"), nullable=False)
    background_asset_url: Mapped[str | None] = mapped_column(String(512), nullable=True)
    canvas_data: Mapped[dict] = mapped_column(JSONType, nullable=False, default=dict)

    bindings: Mapped[list["DiagramBinding"]] = relationship(
        back_populates="diagram", cascade="all, delete-orphan"
    )


class DiagramBinding(Base):
    __tablename__ = "diagram_bindings"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=uuid.uuid4)
    diagram_id: Mapped[uuid.UUID] = mapped_column(GUID, ForeignKey("diagrams.id"), nullable=False)
    shape_id: Mapped[str] = mapped_column(String(255), nullable=False)
    tag_id: Mapped[uuid.UUID] = mapped_column(GUID, ForeignKey("tags.id"), nullable=False)

    diagram: Mapped["Diagram"] = relationship(back_populates="bindings")
