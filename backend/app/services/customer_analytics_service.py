import json
from datetime import datetime, timedelta

from app import db
from app.models import Customer, CustomerMetrics, CustomerSession, Purchase, ActivityLog, ContactLog


def _safe_ratio(numerator, denominator):
    if not denominator:
        return 0.0
    return float(numerator) / float(denominator)


def _signup_quarter(dt):
    quarter = ((dt.month - 1) // 3) + 1
    return f"Q{quarter}"


def _months_between(start, end):
    if not start or not end:
        return 0
    return max(0, (end.year - start.year) * 12 + (end.month - start.month))


def track_activity(customer_id, event_type, event_value=0, metadata=None):
    entry = ActivityLog(
        customer_id=customer_id,
        event_type=event_type,
        event_value=event_value or 0,
        metadata_json=json.dumps(metadata or {}),
    )
    db.session.add(entry)


def track_login(customer_id, device_type='web'):
    session = CustomerSession(customer_id=customer_id, login_at=datetime.utcnow(), device_type=device_type or 'web')
    db.session.add(session)
    track_activity(customer_id, 'login', metadata={'device_type': device_type or 'web'})
    db.session.flush()
    return session


def track_logout(customer_id):
    session = CustomerSession.query.filter_by(customer_id=customer_id, logout_at=None).order_by(CustomerSession.login_at.desc()).first()
    if session:
        now = datetime.utcnow()
        session.logout_at = now
        session.duration_seconds = int((now - session.login_at).total_seconds())
    track_activity(customer_id, 'logout')


def track_purchase(customer_id, total_amount, payment_method='card', used_discount=False, status='completed', item_count=1):
    purchase = Purchase(
        customer_id=customer_id,
        total_amount=total_amount or 0,
        payment_method=payment_method or 'card',
        used_discount=bool(used_discount),
        status=status or 'completed',
        item_count=item_count or 1,
    )
    db.session.add(purchase)
    track_activity(
        customer_id,
        'purchase' if status == 'completed' else 'purchase_status',
        event_value=total_amount or 0,
        metadata={
            'status': status,
            'payment_method': payment_method,
            'used_discount': bool(used_discount),
        },
    )


def recompute_customer_metrics(customer_id):
    customer = Customer.query.get(customer_id)
    if not customer:
        return None

    now = datetime.utcnow()
    metrics = customer.metrics
    if not metrics:
        metrics = CustomerMetrics(customer_id=customer.id, signup_quarter=_signup_quarter(customer.created_at or now))
        db.session.add(metrics)

    sessions = CustomerSession.query.filter_by(customer_id=customer.id).all()
    purchases = Purchase.query.filter_by(customer_id=customer.id).all()
    activities = ActivityLog.query.filter_by(customer_id=customer.id).all()

    completed_purchases = [p for p in purchases if p.status == 'completed']
    abandoned_purchases = [p for p in purchases if p.status == 'abandoned']
    returned_purchases = [p for p in purchases if p.status == 'returned']

    total_sessions = len(sessions)
    session_durations_seconds = []
    for s in sessions:
        if s.logout_at and s.duration_seconds is not None:
            session_durations_seconds.append(max(0, int(s.duration_seconds)))
        elif s.login_at:
            # Include ongoing sessions for real-time averages.
            session_durations_seconds.append(max(0, int((now - s.login_at).total_seconds())))
    pages_per_session = [s.pages_viewed for s in sessions if s.pages_viewed is not None]
    mobile_sessions = [s for s in sessions if (s.device_type or '').lower() == 'mobile']
    total_session_duration_minutes = round(sum(session_durations_seconds) / 60, 2)

    total_completed_value = sum(p.total_amount or 0 for p in completed_purchases)
    completed_count = len(completed_purchases)

    latest_purchase = max((p.created_at for p in completed_purchases), default=None)
    days_since_last_purchase = (now - latest_purchase).days if latest_purchase else 999

    email_sent = len([a for a in activities if a.event_type == 'email_sent'])
    email_open = len([a for a in activities if a.event_type == 'email_open'])

    wishlist_add = sum(1 for a in activities if a.event_type == 'wishlist_add')
    wishlist_remove = sum(1 for a in activities if a.event_type == 'wishlist_remove')

    social_engagement = sum((a.event_value or 0) for a in activities if a.event_type.startswith('social_'))
    support_calls = sum(1 for a in activities if a.event_type == 'support_call')
    reviews_written = sum(1 for a in activities if a.event_type == 'review_written')

    payment_method_count = len({(p.payment_method or '').lower() for p in completed_purchases if p.payment_method})

    one_month_ago = now - timedelta(days=30)
    month_sessions = [s for s in sessions if s.login_at and s.login_at >= one_month_ago]

    metrics.membership_months = _months_between(customer.created_at or now, now)
    metrics.login_frequency = _safe_ratio(len(month_sessions), 4)
    metrics.session_duration_avg = round(_safe_ratio(sum(session_durations_seconds), len(session_durations_seconds)) / 60, 2)
    metrics.pages_per_session = _safe_ratio(sum(pages_per_session), len(pages_per_session))
    metrics.cart_abandonment_rate = _safe_ratio(len(abandoned_purchases), len(purchases))
    metrics.wishlist_items = max(0, wishlist_add - wishlist_remove)
    metrics.total_purchases = total_completed_value
    metrics.days_since_last_purchase = days_since_last_purchase
    metrics.discount_usage_rate = _safe_ratio(sum(1 for p in completed_purchases if p.used_discount), completed_count)
    metrics.returns_rate = _safe_ratio(len(returned_purchases), completed_count)
    metrics.email_open_rate = _safe_ratio(email_open, email_sent)
    metrics.customer_service_calls = support_calls + ContactLog.query.filter_by(customer_id=customer.id, type='support').count()
    metrics.product_reviews_written = reviews_written
    metrics.social_media_engagement_score = social_engagement
    metrics.mobile_app_usage = _safe_ratio(len(mobile_sessions), total_sessions)
    metrics.payment_method_diversity = payment_method_count
    metrics.churned = bool((customer.last_login and (now - customer.last_login).days > 90) or days_since_last_purchase > 120)
    metrics.signup_quarter = _signup_quarter(customer.created_at or now)

    customer.avg_login_frequency = metrics.login_frequency
    customer.avg_session_duration = metrics.session_duration_avg
    customer.avg_pages_per_session = metrics.pages_per_session
    customer.mobile_usage_percent = round(metrics.mobile_app_usage * 100, 2)
    customer.total_purchases = metrics.total_purchases
    customer.total_orders = completed_count
    customer.discount_rate = round(metrics.discount_usage_rate * 100, 2)
    customer.cart_abandonment_rate = round(metrics.cart_abandonment_rate * 100, 2)
    customer.email_open_rate = round(metrics.email_open_rate * 100, 2)
    customer.support_tickets = metrics.customer_service_calls
    customer.product_reviews = metrics.product_reviews_written
    customer.social_engagement_count = int(metrics.social_media_engagement_score)
    customer.signup_quarter = metrics.signup_quarter
    if customer.user:
        customer.user.signup_quarter = metrics.signup_quarter
    customer.churned = metrics.churned
    customer.subscription_status = 'inactive' if metrics.churned else 'active'
    customer.membership_years = round(metrics.membership_months / 12, 2)

    # Keep an explicit runtime attribute for serializers that need total time spent.
    customer.total_session_duration_minutes = total_session_duration_minutes

    return metrics


def recompute_all_customer_metrics():
    processed = 0
    failed = 0

    customers = Customer.query.all()
    for customer in customers:
        try:
            recompute_customer_metrics(customer.id)
            processed += 1
        except Exception:
            failed += 1

    db.session.commit()
    return {
        'processed': processed,
        'failed': failed,
    }
