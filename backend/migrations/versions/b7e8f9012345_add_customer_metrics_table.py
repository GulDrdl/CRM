"""add customer_metrics table

Revision ID: b7e8f9012345
Revises: a1b2c3d4e5f6
Create Date: 2026-04-06

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'b7e8f9012345'
down_revision = 'a1b2c3d4e5f6'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'customer_metrics',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('customer_id', sa.Integer(), nullable=False),
        sa.Column('membership_months', sa.Integer(), nullable=True),
        sa.Column('login_frequency', sa.Float(), nullable=True),
        sa.Column('session_duration_avg', sa.Float(), nullable=True),
        sa.Column('pages_per_session', sa.Float(), nullable=True),
        sa.Column('cart_abandonment_rate', sa.Float(), nullable=True),
        sa.Column('wishlist_items', sa.Integer(), nullable=True),
        sa.Column('total_purchases', sa.Float(), nullable=True),
        sa.Column('average_order_value', sa.Float(), nullable=True),
        sa.Column('days_since_last_purchase', sa.Integer(), nullable=True),
        sa.Column('discount_usage_rate', sa.Float(), nullable=True),
        sa.Column('returns_rate', sa.Float(), nullable=True),
        sa.Column('email_open_rate', sa.Float(), nullable=True),
        sa.Column('customer_service_calls', sa.Integer(), nullable=True),
        sa.Column('product_reviews_written', sa.Integer(), nullable=True),
        sa.Column('social_media_engagement_score', sa.Float(), nullable=True),
        sa.Column('mobile_app_usage', sa.Float(), nullable=True),
        sa.Column('payment_method_diversity', sa.Float(), nullable=True),
        sa.Column('lifetime_value', sa.Float(), nullable=True),
        sa.Column('credit_balance', sa.Float(), nullable=True),
        sa.Column('churned', sa.Boolean(), nullable=True),
        sa.Column('signup_quarter', sa.String(length=10), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['customer_id'], ['customers.id']),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('customer_id')
    )


def downgrade():
    op.drop_table('customer_metrics')
