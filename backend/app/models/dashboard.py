import enum
import uuid

from sqlalchemy import Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base
from app.types import GUID, JSONType


class WidgetType(str, enum.Enum):
    chart = "chart"
    gauge = "gauge"
    kpi = "kpi"


class Dashboard(Base):
    __tablename__ = "dashboards"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    layout: Mapped[dict] = mapped_column(JSONType, nullable=False, default=dict)

    widgets: Mapped[list["Widget"]] = relationship(
        back_populates="dashboard", cascade="all, delete-orphan"
    )


class Widget(Base):
    __tablename__ = "widgets"

    id: Mapped[uuid.UUID] = mapped_column(GUID, primary_key=True, default=uuid.uuid4)
    dashboard_id: Mapped[uuid.UUID] = mapped_column(GUID, ForeignKey("dashboards.id"), nullable=False)
    type: Mapped[WidgetType] = mapped_column(Enum(WidgetType, name="widget_type"), nullable=False)
    # Stored as a JSON list of UUID strings (cross-dialect; Postgres ARRAY(UUID)
    # would be tidier but isn't portable to the sqlite test backend).
    tag_ids: Mapped[list[str]] = mapped_column(JSONType, nullable=False, default=list)
    config: Mapped[dict] = mapped_column(JSONType, nullable=False, default=dict)

    dashboard: Mapped["Dashboard"] = relationship(back_populates="widgets")
