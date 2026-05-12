import re

from flask import current_app

from app import db
from app.models import Customer, ActivityLog
from app.services.email_service import send_email_with_retry, log_email, render_message_template

def _clean(value):
    if value is None:
        return ''
    return str(value).strip()


def _normalize_target_group(group):
    group = _clean(group).lower()
    if group in {'all', 'all customers'}:
        return 'all'
    if group in {'active', 'active customers'}:
        return 'active'
    if group in {'inactive', 'inactive customers'}:
        return 'inactive'
    return None


def _fetch_customers_by_group(target_group):
    query = Customer.query
    if target_group == 'active':
        query = query.filter(Customer.churned.is_(False)).filter(Customer.subscription_status == 'active')
    elif target_group == 'inactive':
        query = query.filter((Customer.churned.is_(True)) | (Customer.subscription_status.in_(['inactive', 'canceled'])))
    return query.order_by(Customer.id.asc()).all()


def _mail_config_ready():
    cfg = current_app.config
    if cfg.get('MAIL_SIMULATE', True):
        return True
    return bool(
        cfg.get('MAIL_ENABLED')
        and cfg.get('MAIL_SERVER')
        and cfg.get('MAIL_PORT')
        and cfg.get('MAIL_USERNAME')
        and cfg.get('MAIL_PASSWORD')
        and cfg.get('MAIL_DEFAULT_SENDER')
    )


def send_customer_contact_email(user, payload):
    customer = Customer.query.filter_by(user_id=user.id).first()
    if not customer:
        return None, {'error': 'Customer profile not found'}, 404

    subject = _clean(payload.get('subject'))
    message = _clean(payload.get('message'))

    if not subject or not message:
        return None, {'error': 'subject and message are required'}, 400

    body = (
        f"Customer Name: {customer.name}\n"
        f"Customer Email: {customer.email}\n"
        f"Subject: {subject}\n\n"
        f"Message:\n{message}\n"
    )
    admin_email = current_app.config.get('ADMIN_CONTACT_EMAIL', 'support@crm.com')

    if not _mail_config_ready():
        return None, {'error': 'Mail service is not configured. Set SMTP variables first.'}, 503

    try:
        success, error_message, attempts = send_email_with_retry(admin_email, subject, body, retries=1)
        log_email(
            email_type='contact',
            recipient_email=admin_email,
            recipient_name='Admin',
            subject=subject,
            body=body,
            status='sent' if success else 'failed',
            error_message=error_message,
            attempts=attempts,
            customer_id=customer.id,
        )
        db.session.add(ActivityLog(
            customer_id=customer.id,
            event_type='contact_email_sent' if success else 'contact_email_failed',
            event_value=0,
            metadata_json=None,
        ))
        db.session.commit()
        if not success:
            return None, {'error': error_message or 'Email send failed'}, 500
        return {'message': 'Message sent to support email'}, None, 200
    except Exception:
        db.session.rollback()
        return None, {'error': 'Could not send contact email'}, 500


def send_bulk_email(user, payload):
    if user.role != 'admin':
        return None, {'error': 'Unauthorized'}, 403

    customer_ids = payload.get('customerIds', [])
    subject = _clean(payload.get('subject'))
    message = _clean(payload.get('message'))

    if not customer_ids or not isinstance(customer_ids, list):
        return None, {'error': 'customerIds array is required'}, 400
    if not subject or not message:
        return None, {'error': 'subject and message are required'}, 400

    if not _mail_config_ready():
        return None, {'error': 'Mail service is not configured. Set SMTP variables first.'}, 503

    placeholders = set(re.findall(r'{{\s*(.*?)\s*}}', message))
    if placeholders and placeholders != {'name'}:
        return None, {'error': 'Only {{name}} placeholder is allowed'}, 400

    customers = Customer.query.filter(Customer.id.in_(customer_ids)).all()
    if not customers:
        return None, {'error': 'No valid customers found'}, 404

    success_count = 0
    failed_count = 0
    details = []

    try:
        for customer in customers:
            personalized_message = render_message_template(message, customer.name)
            body = personalized_message
            success, error_message, attempts = send_email_with_retry(customer.email, subject, body, retries=1)

            log_email(
                email_type='bulk',
                recipient_email=customer.email,
                recipient_name=customer.name,
                subject=subject,
                body=body,
                status='sent' if success else 'failed',
                error_message=error_message,
                attempts=attempts,
                created_by_user_id=user.id,
                customer_id=customer.id,
            )

            if success:
                success_count += 1
                details.append({'email': customer.email, 'status': 'sent'})
            else:
                failed_count += 1
                details.append({'email': customer.email, 'status': 'failed', 'error': error_message})

        db.session.commit()
        return {
            'message': f'Email sent to {success_count} customer{"s" if success_count != 1 else ""}',
            'success_count': success_count,
            'failed_count': failed_count,
            'details': details,
            'total': len(customers),
        }, None, 200
    except Exception:
        db.session.rollback()
        return None, {'error': 'Could not send bulk email'}, 500


def send_single_email(user, payload):
    if user.role != 'admin':
        return None, {'error': 'Unauthorized'}, 403

    customer_id = payload.get('customerId')
    subject = _clean(payload.get('subject'))
    message = _clean(payload.get('message'))

    if not customer_id:
        return None, {'error': 'customerId is required'}, 400
    if not subject or not message:
        return None, {'error': 'subject and message are required'}, 400

    placeholders = set(re.findall(r'{{\s*(.*?)\s*}}', message))
    if placeholders and placeholders != {'name'}:
        return None, {'error': 'Only {{name}} placeholder is allowed'}, 400

    if not _mail_config_ready():
        return None, {'error': 'Mail service is not configured. Set SMTP variables first.'}, 503

    customer = Customer.query.get(customer_id)
    if not customer:
        return None, {'error': 'Customer not found'}, 404

    try:
        personalized_message = render_message_template(message, customer.name)
        success, error_message, attempts = send_email_with_retry(customer.email, subject, personalized_message, retries=1)

        log_email(
            email_type='single',
            recipient_email=customer.email,
            recipient_name=customer.name,
            subject=subject,
            body=personalized_message,
            status='sent' if success else 'failed',
            error_message=error_message,
            attempts=attempts,
            created_by_user_id=user.id,
            customer_id=customer.id,
        )

        db.session.commit()

        if not success:
            return None, {'error': error_message or 'Email send failed'}, 500

        return {
            'message': 'Email sent successfully',
            'success_count': 1,
            'failed_count': 0,
            'customer': {
                'id': customer.id,
                'name': customer.name,
                'email': customer.email,
            },
        }, None, 200
    except Exception:
        db.session.rollback()
        return None, {'error': 'Could not send single email'}, 500
