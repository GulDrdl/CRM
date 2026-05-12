from datetime import datetime

from app import db


class EmailLog(db.Model):
    __tablename__ = 'email_logs'

    id = db.Column(db.Integer, primary_key=True)
    email_type = db.Column(db.String(30), nullable=False)  # contact, bulk, reset, support
    recipient_email = db.Column(db.String(120), nullable=False, index=True)
    recipient_name = db.Column(db.String(120))
    subject = db.Column(db.String(255), nullable=False)
    body = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(20), nullable=False, default='pending')  # pending, sent, failed
    error_message = db.Column(db.Text)
    attempts = db.Column(db.Integer, default=0)
    created_by_user_id = db.Column(db.Integer, db.ForeignKey('users.id'))
    customer_id = db.Column(db.Integer, db.ForeignKey('customers.id'))
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    sent_at = db.Column(db.DateTime)

    customer = db.relationship('Customer', backref=db.backref('email_logs', cascade='all, delete-orphan'))
    creator = db.relationship('User', backref=db.backref('sent_email_logs', cascade='all, delete-orphan'))
