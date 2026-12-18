"""прогресс чтения и просмотра и личные подборки"""

import sqlalchemy as sa
from alembic import op

revision = "df7a9e3bc214"
down_revision = "a713f8d9e602"
branch_labels = None
depends_on = None


def upgrade():
    op.create_unique_constraint("uq_library_owner_entry", "library", ["user_id", "id"])
    op.create_table(
        "library_progress",
        sa.Column("library_id", sa.Uuid(), sa.ForeignKey("library.id", ondelete="CASCADE"), primary_key=True),
        sa.Column("unit", sa.Text(), nullable=False),
        sa.Column("current", sa.Integer(), nullable=False),
        sa.Column("total", sa.Integer()),
        sa.CheckConstraint("unit IN ('chapter','episode')", name="unit"),
        sa.CheckConstraint("current >= 0 AND (total IS NULL OR (total > 0 AND current <= total))", name="range"),
    )
    op.create_table(
        "collections",
        sa.Column("id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), sa.ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("share_token", sa.Text(), unique=True),
        sa.UniqueConstraint("user_id", "id"),
        sa.CheckConstraint("length(btrim(name)) BETWEEN 1 AND 100", name="name"),
    )
    op.create_index("ix_collections_user_id", "collections", ["user_id"])
    op.create_table(
        "collection_items",
        sa.Column("collection_id", sa.Uuid(), primary_key=True),
        sa.Column("library_id", sa.Uuid(), primary_key=True),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.ForeignKeyConstraint(
            ["user_id", "collection_id"], ["collections.user_id", "collections.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(["user_id", "library_id"], ["library.user_id", "library.id"], ondelete="CASCADE"),
    )
    op.create_index("ix_collection_items_user_library", "collection_items", ["user_id", "library_id"])


def downgrade():
    op.drop_table("collection_items")
    op.drop_table("collections")
    op.drop_table("library_progress")
    op.drop_constraint("uq_library_owner_entry", "library", type_="unique")
