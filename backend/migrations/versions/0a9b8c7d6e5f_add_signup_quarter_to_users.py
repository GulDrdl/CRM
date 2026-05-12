"""add signup quarter to users

Revision ID: 0a9b8c7d6e5f
Revises: f1a2b3c4d5e6
Create Date: 2026-04-08 12:30:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '0a9b8c7d6e5f'
down_revision = 'f1a2b3c4d5e6'
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.add_column(sa.Column('signup_quarter', sa.String(length=10), nullable=True))

    op.execute(
        """
        UPDATE users
        SET signup_quarter = (
            SELECT customers.signup_quarter
            FROM customers
            WHERE customers.user_id = users.id
        )
        WHERE signup_quarter IS NULL
        """
    )


def downgrade():
    with op.batch_alter_table('users', schema=None) as batch_op:
        batch_op.drop_column('signup_quarter')
