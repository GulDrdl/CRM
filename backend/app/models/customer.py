from app import db
from datetime import datetime

class Customer(db.Model):
    __tablename__ = 'customers'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    phone = db.Column(db.String(20))
    age = db.Column(db.Integer)
    gender = db.Column(db.String(20))
    country = db.Column(db.String(80))
    city = db.Column(db.String(80))
    membership_years = db.Column(db.Float)
    segment = db.Column(db.String(20), default='Standard')  # High-Value or Standard
    subscription_status = db.Column(db.String(20), default='visitor')  # visitor, active, canceled
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Activity Metrics
    avg_login_frequency = db.Column(db.Float, default=0)  # logins per week
    avg_session_duration = db.Column(db.Float, default=0)  # minutes
    avg_pages_per_session = db.Column(db.Float, default=0)
    mobile_usage_percent = db.Column(db.Float, default=0)  # 0-100
    last_login = db.Column(db.DateTime)
    
    # Sales/Revenue Metrics
    total_purchases = db.Column(db.Float, default=0)
    total_orders = db.Column(db.Integer, default=0)
    discount_rate = db.Column(db.Float, default=0)
    cart_abandonment_rate = db.Column(db.Float, default=0)
    
    # Loyalty Metrics
    churn_risk_score = db.Column(db.Float, default=0)  # 0-100
    churned = db.Column(db.Boolean, default=False)
    email_open_rate = db.Column(db.Float, default=0)  # 0-100
    email_click_rate = db.Column(db.Float, default=0)  # 0-100
    support_tickets = db.Column(db.Integer, default=0)
    support_satisfaction = db.Column(db.Float, default=0)  # 1-5 scale
    product_reviews = db.Column(db.Integer, default=0)
    avg_review_rating = db.Column(db.Float, default=0)  # 1-5 scale
    nps_score = db.Column(db.Integer)  # -100 to 100
    social_media_followers = db.Column(db.Integer, default=0)
    social_engagement_count = db.Column(db.Integer, default=0)
    
    # Segment & Signup Info
    signup_quarter = db.Column(db.String(10))  # Q1, Q2, Q3, Q4
    campaign_source = db.Column(db.String(100))  # organic, referral, paid, etc
    preferred_channel = db.Column(db.String(50))  # email, sms, push, etc
    
    # Segmentation
    segment_name = db.Column(db.String(100))  # e.g. "High-Value Loyal"
    segment_category = db.Column(db.String(30))  # High-Value, At-Risk, Growth, Maintenance, Inactive

    user = db.relationship('User', backref=db.backref('customer', uselist=False))
    metrics = db.relationship(
        'CustomerMetrics',
        back_populates='customer',
        uselist=False,
        cascade='all, delete-orphan'
    )
    notes = db.relationship(
        'CustomerNote',
        back_populates='customer',
        cascade='all, delete-orphan',
        order_by='desc(CustomerNote.created_at)'
    )

    @property
    def total_purchase(self):
        from app.models.contact_log import ContactLog
        total = db.session.query(db.func.sum(ContactLog.amount)).filter(
            ContactLog.customer_id == self.id,
            ContactLog.type == 'purchase'
        ).scalar() or 0
        return total

    def update_segment(self):
        if self.total_purchase > 10000:
            self.segment = 'High-Value'
        else:
            self.segment = 'Standard'