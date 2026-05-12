from datetime import datetime

from app import db


class CustomerSession(db.Model):
    __tablename__ = 'customer_sessions'

    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.id'), nullable=False, index=True)
    login_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    logout_at = db.Column(db.DateTime)
    duration_seconds = db.Column(db.Integer, default=0)
    pages_viewed = db.Column(db.Integer, default=0)
    device_type = db.Column(db.String(20), default='web')

    customer = db.relationship('Customer', backref=db.backref('sessions', cascade='all, delete-orphan'))
