"""drop aov ltv columns

Revision ID: 1b2c3d4e5f6a
Revises: 0a9b8c7d6e5f
Create Date: 2026-04-08 13:15:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '1b2c3d4e5f6a'
down_revision = '0a9b8c7d6e5f'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('customer_metrics', schema=None) as batch_op:
        batch_op.drop_column('average_order_value')
        batch_op.drop_column('lifetime_value')

    with op.batch_alter_table('customers', schema=None) as batch_op:
        batch_op.drop_column('avg_order_value')
        batch_op.drop_column('lifetime_value')


def downgrade():
    with op.batch_alter_table('customers', schema=None) as batch_op:
        batch_op.add_column(sa.Column('avg_order_value', sa.Float(), nullable=True))
        batch_op.add_column(sa.Column('lifetime_value', sa.Float(), nullable=True))

    with op.batch_alter_table('customer_metrics', schema=None) as batch_op:
        batch_op.add_column(sa.Column('average_order_value', sa.Float(), nullable=True))
        batch_op.add_column(sa.Column('lifetime_value', sa.Float(), nullable=True))
