import sqlalchemy as sa
from alembic import op

revision = "3c4d5e6f7a82"
down_revision = "df7a9e3bc214"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("works", sa.Column("catalog_edited", sa.Boolean(), server_default=sa.false(), nullable=False))


def downgrade():
    op.drop_column("works", "catalog_edited")
