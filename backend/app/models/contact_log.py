from app import db
from datetime import datetime

class ContactLog(db.Model):
    __tablename__ = 'contact_logs'

    id = db.Column(db.Integer, primary_key=True)
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.id'), nullable=False)
    type = db.Column(db.String(20), nullable=False)  # purchase, meeting, support
    amount = db.Column(db.Float, default=0)
    date = db.Column(db.DateTime, default=datetime.utcnow)

    customer = db.relationship('Customer', backref='contact_logs')