import re
import secrets
from datetime import datetime, timedelta

from flask import current_app

from werkzeug.security import check_password_hash

from app import db
from app.models import Customer, User
from app.services.email_service import send_password_reset_email, send_email_with_retry, log_email, EmailSendError
from app.services.customer_analytics_service import (
    recompute_customer_metrics,
    track_login,
    track_logout,
    track_activity,
)
from app.utils.jwt_utils import generate_token


COUNTRY_RULES = {
    'Turkey': {'code': '+90', 'cities': ['Istanbul', 'Ankara', 'Izmir', 'Bursa', 'Antalya'], 'phone_regex': r'^\+90\d{10}$'},
    'United States': {'code': '+1', 'cities': ['New York', 'Los Angeles', 'Chicago', 'Houston', 'Miami'], 'phone_regex': r'^\+1\d{10}$'},
    'Germany': {'code': '+49', 'cities': ['Berlin', 'Munich', 'Hamburg', 'Cologne', 'Frankfurt'], 'phone_regex': r'^\+49\d{10,11}$'},
    'United Kingdom': {'code': '+44', 'cities': ['London', 'Manchester', 'Birmingham', 'Leeds', 'Liverpool'], 'phone_regex': r'^\+44\d{10}$'},
}

ALLOWED_GENDERS = {'Male', 'Female', 'Other'}
EMAIL_REGEX = re.compile(r'^[^@\s]+@[^@\s]+\.[^@\s]+$')


def _clean(value):
    if value is None:
        return ''
    return str(value).strip()


def _normalize_phone(phone):
    raw = _clean(phone)
    if raw.startswith('+'):
        return '+' + re.sub(r'\D', '', raw[1:])
    return re.sub(r'\D', '', raw)


def _safe_username(seed):
    base = re.sub(r'[^a-zA-Z0-9_.-]', '_', seed or 'customer').strip('_.-')
    return (base or 'customer')[:60]


def _unique_username(seed):
    base = _safe_username(seed)
    candidate = base
    idx = 1
    existing = {u[0] for u in db.session.query(User.username).all()}
    while candidate in existing:
        suffix = f'_{idx}'
        candidate = f"{base[: max(1, 60 - len(suffix))]}{suffix}"
        idx += 1
    return candidate


def _parse_age(raw):
    try:
        age = int(raw)
    except (ValueError, TypeError):
        return None
    if age < 0 or age > 120:
        return None
    return age


def _validate_password(password):
    if not password or len(password) < 8:
        return 'Password must be at least 8 characters.'
    if not re.search(r'[A-Za-z]', password) or not re.search(r'\d', password):
        return 'Password must include letters and numbers.'
    return None


def _serialize_customer_profile(customer):
    return {
        'name': customer.name,
        'email': customer.email,
        'phone': customer.phone,
        'age': customer.age,
        'gender': customer.gender,
        'country': customer.country,
        'city': customer.city,
        'subscription_status': customer.subscription_status,
        'signup_quarter': customer.signup_quarter,
        'user_signup_quarter': customer.user.signup_quarter if customer.user else None,
        'last_login': customer.last_login.isoformat() if customer.last_login else None,
        'created_at': customer.created_at.isoformat() if customer.created_at else None,
    }


def _send_email_change_notification(user, customer, old_email, new_email):
    if not new_email:
        return

    subject = 'Your CRM email was updated'
    body = (
        f"Hello {customer.name},\n\n"
        "Your account email address has been changed successfully.\n\n"
        f"Previous email: {old_email or '-'}\n"
        f"New email: {new_email}\n\n"
        "If you did not make this change, please contact support immediately."
    )

    success, error_message, attempts = send_email_with_retry(new_email, subject, body, retries=1)
    log_email(
        email_type='email_change_notice',
        recipient_email=new_email,
        recipient_name=customer.name,
        subject=subject,
        body=body,
        status='sent' if success else 'failed',
        error_message=error_message,
        attempts=attempts,
        customer_id=customer.id,
        created_by_user_id=user.id,
    )

    if not success:
        current_app.logger.warning('Email change notification failed for user_id=%s: %s', user.id, error_message)


def _current_signup_quarter(dt=None):
    value = dt or datetime.utcnow()
    return f"Q{((value.month - 1) // 3) + 1}"


def _total_session_duration_minutes(customer):
    sessions = getattr(customer, 'sessions', []) or []
    now = datetime.utcnow()
    total_seconds = 0
    for session in sessions:
        if session.logout_at and session.duration_seconds is not None:
            total_seconds += max(0, int(session.duration_seconds))
        elif session.login_at:
            total_seconds += max(0, int((now - session.login_at).total_seconds()))
    return round(total_seconds / 60, 2)


def _serialize_dashboard(customer):
    metrics = customer.metrics
    return {
        'profile': _serialize_customer_profile(customer),
        'metrics': {
            'login_frequency': metrics.login_frequency if metrics else 0,
            'average_session_duration': metrics.session_duration_avg if metrics else 0,
            'session_duration_avg': metrics.session_duration_avg if metrics else 0,
            'total_session_duration_minutes': _total_session_duration_minutes(customer),
            'pages_per_session': metrics.pages_per_session if metrics else 0,
            'total_purchases': metrics.total_purchases if metrics else 0,
            'days_since_last_purchase': metrics.days_since_last_purchase if metrics else 999,
            'churned': metrics.churned if metrics else bool(customer.churned),
            'membership_years': customer.membership_years or 0,
            'signup_quarter': customer.signup_quarter or (metrics.signup_quarter if metrics else None),
        },
    }


def register_customer(payload):
    name = _clean(payload.get('name'))
    email = _clean(payload.get('email')).lower()
    phone = _normalize_phone(payload.get('phone'))
    gender = _clean(payload.get('gender')).title()
    country = _clean(payload.get('country'))
    city = _clean(payload.get('city'))
    password = payload.get('password')
    age = _parse_age(payload.get('age'))

    if not all([name, email, phone, gender, country, city]) or age is None:
        return None, {'error': 'name, age, gender, country, city, email, phone and password are required'}, 400

    if not EMAIL_REGEX.match(email):
        return None, {'error': 'Invalid email format'}, 400

    if gender not in ALLOWED_GENDERS:
        return None, {'error': 'Invalid gender'}, 400

    country_rule = COUNTRY_RULES.get(country)
    if not country_rule:
        return None, {'error': 'Invalid country'}, 400

    if city not in country_rule['cities']:
        return None, {'error': 'Invalid city for selected country'}, 400

    if not re.match(country_rule['phone_regex'], phone):
        return None, {'error': 'Phone format does not match selected country'}, 400

    password_error = _validate_password(password)
    if password_error:
        return None, {'error': password_error}, 400

    if Customer.query.filter_by(email=email).first() or User.query.filter_by(email=email).first():
        return None, {'error': 'Email already exists'}, 409

    try:
        username = _unique_username(email.split('@')[0])
        signup_quarter = _current_signup_quarter()
        user = User(username=username, email=email, role='customer', is_active=True, signup_quarter=signup_quarter)
        user.set_password(password)
        db.session.add(user)
        db.session.flush()

        customer = Customer(
            user_id=user.id,
            name=name,
            email=email,
            phone=phone,
            age=age,
            gender=gender,
            country=country,
            city=city,
            subscription_status='active',
            churned=False,
            signup_quarter=signup_quarter,
        )
        db.session.add(customer)
        db.session.flush()

        recompute_customer_metrics(customer.id)
        db.session.commit()

        token = generate_token(str(user.id), user.role, user.email)
        return {
            'token': token,
            'user': {'id': user.id, 'email': user.email, 'role': user.role},
            'profile': _serialize_customer_profile(customer),
        }, None, 201
    except Exception:
        db.session.rollback()
        return None, {'error': 'Could not register customer'}, 500


def customer_login(identifier, password):
    identifier = _clean(identifier)
    user = User.query.filter((User.username == identifier) | (User.email == identifier.lower())).first()
    if not user or user.role != 'customer' or not user.is_active:
        return None, {'error': 'Invalid credentials'}, 401

    if not check_password_hash(user.password_hash, password):
        return None, {'error': 'Invalid credentials'}, 401

    customer = Customer.query.filter_by(user_id=user.id).first()
    if not customer:
        return None, {'error': 'Customer profile not found'}, 404

    try:
        track_login(customer.id)
        customer.last_login = datetime.utcnow()
        recompute_customer_metrics(customer.id)
        if customer.signup_quarter and user.signup_quarter != customer.signup_quarter:
            user.signup_quarter = customer.signup_quarter
        db.session.commit()
        token = generate_token(str(user.id), user.role, user.email)
        return {
            'token': token,
            'user': {'id': user.id, 'email': user.email, 'role': user.role},
            'profile': _serialize_customer_profile(customer),
        }, None, 200
    except Exception:
        db.session.rollback()
        return None, {'error': 'Could not complete login'}, 500


def customer_logout(user):
    customer = Customer.query.filter_by(user_id=user.id).first()
    if not customer:
        return {'message': 'Logged out'}, 200

    try:
        track_logout(customer.id)
        recompute_customer_metrics(customer.id)
        if customer.signup_quarter and user.signup_quarter != customer.signup_quarter:
            user.signup_quarter = customer.signup_quarter
        db.session.commit()
        return {'message': 'Logged out'}, 200
    except Exception:
        db.session.rollback()
        return {'error': 'Could not complete logout'}, 500


def get_customer_dashboard(user):
    customer = Customer.query.filter_by(user_id=user.id).first()
    if not customer:
        return None, {'error': 'Customer profile not found'}, 404

    recompute_customer_metrics(customer.id)
    if customer.signup_quarter and user.signup_quarter != customer.signup_quarter:
        user.signup_quarter = customer.signup_quarter
    db.session.commit()
    return _serialize_dashboard(customer), None, 200

def update_customer_profile(user, payload):
    customer = Customer.query.filter_by(user_id=user.id).first()
    if not customer:
        return None, {'error': 'Customer profile not found'}, 404

    name = _clean(payload.get('name'))
    email = _clean(payload.get('email')).lower()
    phone = _normalize_phone(payload.get('phone'))
    gender = _clean(payload.get('gender')).title()
    country = _clean(payload.get('country'))
    city = _clean(payload.get('city'))
    age = _parse_age(payload.get('age'))

    if not all([name, email, phone, gender, country, city]) or age is None:
        return None, {'error': 'name, age, gender, country, city, email and phone are required'}, 400

    if not EMAIL_REGEX.match(email):
        return None, {'error': 'Invalid email format'}, 400

    if gender not in ALLOWED_GENDERS:
        return None, {'error': 'Invalid gender'}, 400

    country_rule = COUNTRY_RULES.get(country)
    if not country_rule:
        return None, {'error': 'Invalid country'}, 400

    if city not in country_rule['cities']:
        return None, {'error': 'Invalid city for selected country'}, 400

    if not re.match(country_rule['phone_regex'], phone):
        return None, {'error': 'Phone format does not match selected country'}, 400

    existing_customer = Customer.query.filter(Customer.email == email, Customer.id != customer.id).first()
    if existing_customer:
        return None, {'error': 'Email already exists'}, 409

    existing_user = User.query.filter(User.email == email, User.id != user.id).first()
    if existing_user:
        return None, {'error': 'Email already exists'}, 409

    try:
        old_email = (customer.email or '').strip().lower()
        email_changed = old_email != email

        customer.name = name
        customer.email = email
        customer.phone = phone
        customer.age = age
        customer.gender = gender
        customer.country = country
        customer.city = city
        user.email = email

        track_activity(customer.id, 'profile_updated')
        if email_changed:
            track_activity(customer.id, 'email_updated')
            _send_email_change_notification(user, customer, old_email, email)

        recompute_customer_metrics(customer.id)
        db.session.commit()
        return {
            'profile': _serialize_customer_profile(customer),
            'user': {'id': user.id, 'email': user.email, 'role': user.role},
            'email_changed': email_changed,
            'message': 'Email updated' if email_changed else 'Profile updated',
        }, None, 200
    except Exception:
        db.session.rollback()
        return None, {'error': 'Could not update profile'}, 500


def change_customer_password(user, payload):
    current_password = payload.get('current_password')
    new_password = payload.get('new_password')

    if not current_password or not new_password:
        return {'error': 'current_password and new_password are required'}, 400

    if not user.check_password(current_password):
        return {'error': 'Current password is invalid'}, 400

    password_error = _validate_password(new_password)
    if password_error:
        return {'error': password_error}, 400

    try:
        user.set_password(new_password)
        user.reset_password_token = None
        user.reset_password_expires_at = None
        db.session.commit()
        return {'message': 'Password updated successfully'}, 200
    except Exception:
        db.session.rollback()
        return {'error': 'Could not update password'}, 500


def forgot_password(payload):
    email = _clean(payload.get('email')).lower()
    if not email:
        return {'message': 'If the email exists, reset instructions have been sent.'}, 200

    user = User.query.filter_by(email=email).first()
    if not user or user.role != 'customer':
        return {'message': 'If the email exists, reset instructions have been sent.'}, 200

    token = secrets.token_urlsafe(32)
    expires_at = datetime.utcnow() + timedelta(minutes=30)

    try:
        user.reset_password_token = token
        user.reset_password_expires_at = expires_at

        customer = Customer.query.filter_by(user_id=user.id).first()
        if customer:
            track_activity(customer.id, 'password_reset_requested')

        db.session.commit()

        try:
            send_password_reset_email(user.email, token)
        except EmailSendError:
            # Do not leak internal details; keep response generic.
            if customer:
                track_activity(customer.id, 'password_reset_email_failed')
                db.session.commit()

        response = {'message': 'If the email exists, reset instructions have been sent.'}
        if not user.email:
            response['message'] = 'If the email exists, reset instructions have been sent.'
        return response, 200
    except Exception:
        db.session.rollback()
        return {'error': 'Could not process request'}, 500


def reset_password(payload):
    token = _clean(payload.get('token'))
    new_password = payload.get('new_password')

    if not token or not new_password:
        return {'error': 'token and new_password are required'}, 400

    password_error = _validate_password(new_password)
    if password_error:
        return {'error': password_error}, 400

    user = User.query.filter_by(reset_password_token=token).first()
    if not user or not user.reset_password_expires_at or user.reset_password_expires_at < datetime.utcnow():
        return {'error': 'Token is invalid or expired'}, 400

    try:
        user.set_password(new_password)
        user.reset_password_token = None
        user.reset_password_expires_at = None

        customer = Customer.query.filter_by(user_id=user.id).first()
        if customer:
            track_activity(customer.id, 'password_reset_completed')

        db.session.commit()
        return {'message': 'Password reset successful'}, 200
    except Exception:
        db.session.rollback()
        return {'error': 'Could not reset password'}, 500


def create_support_message(user, payload):
    customer = Customer.query.filter_by(user_id=user.id).first()
    if not customer:
        return None, {'error': 'Customer profile not found'}, 404

    content = _clean(payload.get('content'))
    if not content:
        return None, {'error': 'content is required'}, 400

    try:
        admin_email = current_app.config.get('ADMIN_CONTACT_EMAIL', 'support@crm.com')
        subject = f'Support Request - {customer.name}'
        body = (
            f"Customer Name: {customer.name}\n"
            f"Customer Email: {customer.email}\n"
            f"Customer ID: {customer.id}\n\n"
            f"Message:\n{content}\n"
        )

        success, error_message, attempts = send_email_with_retry(admin_email, subject, body, retries=1)
        log_email(
            email_type='support',
            recipient_email=admin_email,
            recipient_name='Admin',
            subject=subject,
            body=body,
            status='sent' if success else 'failed',
            error_message=error_message,
            attempts=attempts,
            customer_id=customer.id,
            created_by_user_id=user.id,
        )

        if not success:
            db.session.rollback()
            return None, {'error': error_message or 'Could not send support message'}, 500

        track_activity(customer.id, 'support_call')
        recompute_customer_metrics(customer.id)
        db.session.commit()
        return {'message': 'Support message sent'}, None, 201
    except Exception:
        db.session.rollback()
        return None, {'error': 'Could not send support message'}, 500
