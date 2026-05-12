from datetime import datetime

from app import db


class Purchase(db.Model):
    __tablename__ = 'purchases'

    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.id'), nullable=False, index=True)
    total_amount = db.Column(db.Float, default=0, nullable=False)
    payment_method = db.Column(db.String(50), default='card')
    used_discount = db.Column(db.Boolean, default=False)
    status = db.Column(db.String(20), default='completed')  # completed, abandoned, returned
    item_count = db.Column(db.Integer, default=1)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    customer = db.relationship('Customer', backref=db.backref('purchases', cascade='all, delete-orphan'))
