from datetime import datetime

from app import db


class ActivityLog(db.Model):
    __tablename__ = 'activity_logs'

    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.id'), nullable=False, index=True)
    event_type = db.Column(db.String(60), nullable=False, index=True)
    event_value = db.Column(db.Float, default=0)
    metadata_json = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    customer = db.relationship('Customer', backref=db.backref('activity_logs', cascade='all, delete-orphan'))
