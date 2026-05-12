from datetime import datetime

from app import db


class CustomerMetrics(db.Model):
    __tablename__ = 'customer_metrics'

    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.id'), nullable=False, unique=True)

    membership_months = db.Column(db.Integer, default=0)
    login_frequency = db.Column(db.Float, default=0)
    session_duration_avg = db.Column(db.Float, default=0)
    pages_per_session = db.Column(db.Float, default=0)
    cart_abandonment_rate = db.Column(db.Float, default=0)
    wishlist_items = db.Column(db.Integer, default=0)
    total_purchases = db.Column(db.Float, default=0)
    days_since_last_purchase = db.Column(db.Integer, default=999)
    discount_usage_rate = db.Column(db.Float, default=0)
    returns_rate = db.Column(db.Float, default=0)
    email_open_rate = db.Column(db.Float, default=0)
    customer_service_calls = db.Column(db.Integer, default=0)
    product_reviews_written = db.Column(db.Integer, default=0)
    social_media_engagement_score = db.Column(db.Float, default=0)
    mobile_app_usage = db.Column(db.Float, default=0)
    payment_method_diversity = db.Column(db.Float, default=0)
    credit_balance = db.Column(db.Float, default=0)
    churned = db.Column(db.Boolean, default=False)
    signup_quarter = db.Column(db.String(10), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    customer = db.relationship('Customer', back_populates='metrics')
