"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-08-29

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS timescaledb")

    op.create_table(
        "assets",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("type", sa.String(100), nullable=False),
        sa.Column("parent_asset_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("assets.id"), nullable=True),
        sa.Column("metadata", postgresql.JSONB, nullable=False, server_default="{}"),
    )

    data_type_enum = postgresql.ENUM("float", "int", "bool", "string", name="data_type")
    source_type_enum = postgresql.ENUM("mock", "opcua", "mqtt", name="source_type")

    op.create_table(
        "tags",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("asset_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("assets.id"), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("unit", sa.String(50), nullable=True),
        sa.Column("data_type", data_type_enum, nullable=False, server_default="float"),
        sa.Column("source_type", source_type_enum, nullable=False, server_default="mock"),
        sa.Column("source_config", postgresql.JSONB, nullable=False, server_default="{}"),
    )

    op.create_table(
        "timeseries_readings",
        sa.Column("tag_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tags.id"), nullable=False),
        sa.Column("timestamp", sa.DateTime(timezone=True), nullable=False),
        sa.Column("value", sa.Float, nullable=False),
        sa.PrimaryKeyConstraint("tag_id", "timestamp"),
    )
    op.execute(
        "SELECT create_hypertable('timeseries_readings', 'timestamp', if_not_exists => TRUE)"
    )
    op.create_index(
        "ix_timeseries_readings_tag_timestamp",
        "timeseries_readings",
        ["tag_id", "timestamp"],
    )

    op.create_table(
        "dashboards",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("layout", postgresql.JSONB, nullable=False, server_default="{}"),
    )

    widget_type_enum = postgresql.ENUM("chart", "gauge", "kpi", name="widget_type")

    op.create_table(
        "widgets",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("dashboard_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("dashboards.id"), nullable=False),
        sa.Column("type", widget_type_enum, nullable=False),
        sa.Column("tag_ids", postgresql.JSONB, nullable=False, server_default="[]"),
        sa.Column("config", postgresql.JSONB, nullable=False, server_default="{}"),
    )

    diagram_mode_enum = postgresql.ENUM("canvas", "imported", name="diagram_mode")

    op.create_table(
        "diagrams",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("mode", diagram_mode_enum, nullable=False),
        sa.Column("background_asset_url", sa.String(512), nullable=True),
        sa.Column("canvas_data", postgresql.JSONB, nullable=False, server_default="{}"),
    )

    op.create_table(
        "diagram_bindings",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("diagram_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("diagrams.id"), nullable=False),
        sa.Column("shape_id", sa.String(255), nullable=False),
        sa.Column("tag_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("tags.id"), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("diagram_bindings")
    op.drop_table("diagrams")
    op.execute("DROP TYPE IF EXISTS diagram_mode")
    op.drop_table("widgets")
    op.execute("DROP TYPE IF EXISTS widget_type")
    op.drop_table("dashboards")
    op.drop_table("timeseries_readings")
    op.drop_table("tags")
    op.execute("DROP TYPE IF EXISTS source_type")
    op.execute("DROP TYPE IF EXISTS data_type")
    op.drop_table("assets")
