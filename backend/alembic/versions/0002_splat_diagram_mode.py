"""add splat diagram mode

Revision ID: 0002
Revises: 0001
Create Date: 2026-08-29

"""
from typing import Sequence, Union

from alembic import op

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("ALTER TYPE diagram_mode ADD VALUE IF NOT EXISTS 'splat'")


def downgrade() -> None:
    # Postgres has no ALTER TYPE ... DROP VALUE; a real downgrade would require
    # rebuilding the enum type. Left as a no-op since v1 never wrote this value.
    pass
