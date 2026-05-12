import smtplib
from datetime import datetime
from email.message import EmailMessage

from flask import current_app

from app import db
from app.models import EmailLog


class EmailSendError(Exception):
    pass


def send_email(to_email, subject, body):
    cfg = current_app.config
    simulate = cfg.get('MAIL_SIMULATE', True)

    if not cfg.get('MAIL_ENABLED'):
        if simulate:
            current_app.logger.info('Simulated email send to %s with subject %s', to_email, subject)
            return
        raise EmailSendError('Email service is disabled')

    sender = cfg.get('MAIL_DEFAULT_SENDER')
    username = cfg.get('MAIL_USERNAME')
    password = cfg.get('MAIL_PASSWORD')
    server = cfg.get('MAIL_SERVER')
    port = cfg.get('MAIL_PORT')
    use_tls = cfg.get('MAIL_USE_TLS')
    use_ssl = cfg.get('MAIL_USE_SSL')

    if not all([sender, username, password, server, port]):
        if simulate:
            current_app.logger.info('Simulated email send to %s with subject %s', to_email, subject)
            return
        raise EmailSendError('Mail configuration is incomplete')

    message = EmailMessage()
    message['From'] = sender
    message['To'] = to_email
    message['Subject'] = subject
    message.set_content(body)

    try:
        if use_ssl:
            with smtplib.SMTP_SSL(server, port, timeout=20) as smtp:
                smtp.login(username, password)
                smtp.send_message(message)
        else:
            with smtplib.SMTP(server, port, timeout=20) as smtp:
                if use_tls:
                    smtp.starttls()
                smtp.login(username, password)
                smtp.send_message(message)
    except Exception as exc:
        raise EmailSendError('Email send failed') from exc


def send_email_with_retry(to_email, subject, body, *, retries=1):
    last_error = None
    for attempt in range(retries + 1):
        try:
            send_email(to_email, subject, body)
            return True, None, attempt + 1
        except EmailSendError as exc:
            last_error = str(exc)
    return False, last_error or 'Email send failed', retries + 1


def log_email(*, email_type, recipient_email, recipient_name=None, subject, body, status, error_message=None, attempts=1, created_by_user_id=None, customer_id=None):
    entry = EmailLog(
        email_type=email_type,
        recipient_email=recipient_email,
        recipient_name=recipient_name,
        subject=subject,
        body=body,
        status=status,
        error_message=error_message,
        attempts=attempts,
        created_by_user_id=created_by_user_id,
        customer_id=customer_id,
        sent_at=datetime.utcnow() if status == 'sent' else None,
    )
    db.session.add(entry)
    return entry


def send_password_reset_email(to_email, reset_token):
    base_url = current_app.config.get('FRONTEND_BASE_URL', 'http://localhost:5173').rstrip('/')
    reset_link = f"{base_url}/customer/reset-password?token={reset_token}"
    subject = 'CRM Password Reset Request'
    body = (
        'We received a request to reset your password.\n\n'
        f'Use this link to reset your password: {reset_link}\n\n'
        'This link expires in 30 minutes.\n'
        'If you did not request this, please ignore this email.'
    )
    send_email(to_email, subject, body)


def render_message_template(message, customer_name):
    return (message or '').replace('{{name}}', customer_name or '')
