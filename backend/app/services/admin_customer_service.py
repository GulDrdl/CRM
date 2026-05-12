import re
from datetime import datetime

from werkzeug.security import generate_password_hash

from app import db
from app.models import Customer, CustomerMetrics, CustomerNote, User, Message, Meeting, ContactLog


COUNTRY_RULES = {
    "Turkey": {
        "code": "+90",
        "cities": ["Istanbul", "Ankara", "Izmir", "Bursa", "Antalya"],
        "phone_regex": r"^\+90\d{10}$",
    },
    "United States": {
        "code": "+1",
        "cities": ["New York", "Los Angeles", "Chicago", "Houston", "Miami"],
        "phone_regex": r"^\+1\d{10}$",
    },
    "Germany": {
        "code": "+49",
        "cities": ["Berlin", "Munich", "Hamburg", "Cologne", "Frankfurt"],
        "phone_regex": r"^\+49\d{10,11}$",
    },
    "United Kingdom": {
        "code": "+44",
        "cities": ["London", "Manchester", "Birmingham", "Leeds", "Liverpool"],
        "phone_regex": r"^\+44\d{10}$",
    },
}

ALLOWED_GENDERS = {"Male", "Female", "Other"}


def _clean(value):
    if value is None:
        return ""
    return str(value).strip()


def _normalize_email(email):
    return _clean(email).lower()


def _is_valid_email(email):
    return bool(re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email or ""))


def _normalize_phone(phone):
    phone = _clean(phone)
    if not phone:
        return ""
    if phone.startswith("+"):
        return "+" + re.sub(r"\D", "", phone[1:])
    return re.sub(r"\D", "", phone)


def _safe_username(seed):
    base = re.sub(r"[^a-zA-Z0-9_.-]", "_", seed or "customer")
    base = base.strip("_.-") or "customer"
    return base[:60]


def _unique_username(base_username):
    reserved_usernames = {u[0] for u in db.session.query(User.username).all()}
    base = _safe_username(base_username)
    candidate = base
    idx = 1
    while candidate in reserved_usernames:
        suffix = f"_{idx}"
        candidate = f"{base[: max(1, 60 - len(suffix))]}{suffix}"
        idx += 1
    return candidate


def _current_signup_quarter(now=None):
    now = now or datetime.utcnow()
    quarter = ((now.month - 1) // 3) + 1
    return f"Q{quarter}"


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


def _serialize_customer(customer):
    metrics = customer.metrics

    metrics_payload = {
        "membership_months": 0,
        "login_frequency": 0,
        "session_duration_avg": 0,
        "total_session_duration_minutes": _total_session_duration_minutes(customer),
        "pages_per_session": 0,
        "cart_abandonment_rate": 0,
        "wishlist_items": 0,
        "total_purchases": 0,
        "days_since_last_purchase": 999,
        "discount_usage_rate": 0,
        "returns_rate": 0,
        "email_open_rate": 0,
        "customer_service_calls": 0,
        "product_reviews_written": 0,
        "social_media_engagement_score": 0,
        "mobile_app_usage": 0,
        "payment_method_diversity": 0,
        "credit_balance": 0,
        "churned": bool(customer.churned),
        "signup_quarter": customer.signup_quarter,
    }

    if metrics:
        metrics_payload = {
            "membership_months": metrics.membership_months,
            "login_frequency": metrics.login_frequency,
            "session_duration_avg": metrics.session_duration_avg,
            "total_session_duration_minutes": _total_session_duration_minutes(customer),
            "pages_per_session": metrics.pages_per_session,
            "cart_abandonment_rate": metrics.cart_abandonment_rate,
            "wishlist_items": metrics.wishlist_items,
            "total_purchases": metrics.total_purchases,
            "days_since_last_purchase": metrics.days_since_last_purchase,
            "discount_usage_rate": metrics.discount_usage_rate,
            "returns_rate": metrics.returns_rate,
            "email_open_rate": metrics.email_open_rate,
            "customer_service_calls": metrics.customer_service_calls,
            "product_reviews_written": metrics.product_reviews_written,
            "social_media_engagement_score": metrics.social_media_engagement_score,
            "mobile_app_usage": metrics.mobile_app_usage,
            "payment_method_diversity": metrics.payment_method_diversity,
            "credit_balance": metrics.credit_balance,
            "churned": metrics.churned,
            "signup_quarter": metrics.signup_quarter,
        }

    return {
        "id": customer.id,
        "name": customer.name,
        "email": customer.email,
        "phone": customer.phone,
        "age": customer.age,
        "gender": customer.gender,
        "country": customer.country,
        "city": customer.city,
        "subscription_status": customer.subscription_status,
        "churned": customer.churned,
        "membership_years": customer.membership_years,
        "segment": customer.segment,
        "segment_name": customer.segment_name,
        "segment_category": customer.segment_category,
        "avg_login_frequency": customer.avg_login_frequency,
        "avg_session_duration": customer.avg_session_duration,
        "total_session_duration_minutes": _total_session_duration_minutes(customer),
        "avg_pages_per_session": customer.avg_pages_per_session,
        "mobile_usage_percent": customer.mobile_usage_percent,
        "last_login": customer.last_login.isoformat() if customer.last_login else None,
        "total_purchases": customer.total_purchases,
        "total_orders": customer.total_orders,
        "discount_rate": customer.discount_rate,
        "cart_abandonment_rate": customer.cart_abandonment_rate,
        "churn_risk_score": customer.churn_risk_score,
        "email_open_rate": customer.email_open_rate,
        "email_click_rate": customer.email_click_rate,
        "support_tickets": customer.support_tickets,
        "support_satisfaction": customer.support_satisfaction,
        "product_reviews": customer.product_reviews,
        "avg_review_rating": customer.avg_review_rating,
        "nps_score": customer.nps_score,
        "social_media_followers": customer.social_media_followers,
        "social_engagement_count": customer.social_engagement_count,
        "signup_quarter": customer.signup_quarter,
        "campaign_source": customer.campaign_source,
        "preferred_channel": customer.preferred_channel,
        "created_at": customer.created_at.isoformat() if customer.created_at else None,
        "metrics": metrics_payload,
    }


def get_customer_details(customer_id):
    customer = Customer.query.get(customer_id)
    if not customer:
        return None, {"error": "Customer not found"}, 404

    return _serialize_customer(customer), None, 200


def _serialize_note(note):
    return {
        "id": note.id,
        "customer_id": note.customer_id,
        "author_user_id": note.author_user_id,
        "content": note.content,
        "created_at": note.created_at.isoformat() if note.created_at else None,
        "updated_at": note.updated_at.isoformat() if note.updated_at else None,
    }


def get_customer_notes(customer_id):
    customer = Customer.query.get(customer_id)
    if not customer:
        return None, {"error": "Customer not found"}, 404

    notes = CustomerNote.query.filter_by(customer_id=customer_id).order_by(CustomerNote.created_at.desc()).all()
    return [_serialize_note(note) for note in notes], None, 200


def add_customer_note(customer_id, author_user_id, payload):
    customer = Customer.query.get(customer_id)
    if not customer:
        return None, {"error": "Customer not found"}, 404

    content = _clean(payload.get("content"))
    if not content:
        return None, {"error": "Note content is required"}, 400

    if len(content) > 5000:
        return None, {"error": "Note is too long"}, 400

    try:
        note = CustomerNote(
            customer_id=customer_id,
            author_user_id=author_user_id,
            content=content,
        )
        db.session.add(note)
        db.session.commit()
        return _serialize_note(note), None, 201
    except Exception:
        db.session.rollback()
        return None, {"error": "Could not add note"}, 500


def update_customer_note(customer_id, note_id, payload):
    note = CustomerNote.query.filter_by(id=note_id, customer_id=customer_id).first()
    if not note:
        return None, {"error": "Note not found"}, 404

    content = _clean(payload.get("content"))
    if not content:
        return None, {"error": "Note content is required"}, 400

    if len(content) > 5000:
        return None, {"error": "Note is too long"}, 400

    try:
        note.content = content
        db.session.commit()
        return _serialize_note(note), None, 200
    except Exception:
        db.session.rollback()
        return None, {"error": "Could not update note"}, 500


def delete_customer_note(customer_id, note_id):
    note = CustomerNote.query.filter_by(id=note_id, customer_id=customer_id).first()
    if not note:
        return {"error": "Note not found"}, 404

    try:
        db.session.delete(note)
        db.session.commit()
        return {"message": "Note deleted"}, 200
    except Exception:
        db.session.rollback()
        return {"error": "Could not delete note"}, 500


def _parse_age(age_raw):
    if age_raw in (None, ""):
        return None, None

    try:
        age = int(age_raw)
    except (TypeError, ValueError):
        return None, {"error": "Invalid age"}

    if age < 0 or age > 120:
        return None, {"error": "Age must be between 0 and 120"}

    return age, None


def create_customer_with_metrics(payload):
    name = _clean(payload.get("name"))
    email = _normalize_email(payload.get("email"))
    phone = _normalize_phone(payload.get("phone"))
    gender = _clean(payload.get("gender"))
    country = _clean(payload.get("country"))
    city = _clean(payload.get("city"))

    age, age_error = _parse_age(payload.get("age"))
    if age_error:
        return None, age_error, 400

    if age is None:
        return None, {"error": "age is required"}, 400

    if not name or not email or not phone or not gender or not country or not city:
        return None, {"error": "name, age, gender, country, city, email and phone are required"}, 400

    if not _is_valid_email(email):
        return None, {"error": "Invalid email"}, 400

    gender = gender.title()
    if gender not in ALLOWED_GENDERS:
        return None, {"error": "Invalid gender"}, 400

    country_rule = COUNTRY_RULES.get(country)
    if not country_rule:
        return None, {"error": "Invalid country"}, 400

    if city not in country_rule["cities"]:
        return None, {"error": "Invalid city for selected country"}, 400

    if not re.match(country_rule["phone_regex"], phone):
        return None, {"error": "Phone number format is invalid for selected country"}, 400

    if Customer.query.filter_by(email=email).first():
        return None, {"error": "Email already exists"}, 409

    username_seed = email.split("@")[0]
    username = _unique_username(username_seed)

    try:
        signup_quarter = _current_signup_quarter()
        user = User(username=username, email=email, role='customer', signup_quarter=signup_quarter)
        user.password_hash = generate_password_hash("ChangeMe123!")
        db.session.add(user)
        db.session.flush()

        customer = Customer(
            user_id=user.id,
            name=name,
            email=email,
            phone=phone or None,
            age=age,
            gender=gender or None,
            country=country or None,
            city=city or None,
            signup_quarter=signup_quarter,
        )
        db.session.add(customer)
        db.session.flush()

        metrics = CustomerMetrics(
            customer_id=customer.id,
            membership_months=0,
            login_frequency=0,
            session_duration_avg=0,
            pages_per_session=0,
            cart_abandonment_rate=0,
            wishlist_items=0,
            total_purchases=0,
            days_since_last_purchase=999,
            discount_usage_rate=0,
            returns_rate=0,
            email_open_rate=0,
            customer_service_calls=0,
            product_reviews_written=0,
            social_media_engagement_score=0,
            mobile_app_usage=0,
            payment_method_diversity=0,
            credit_balance=0,
            churned=False,
            signup_quarter=_current_signup_quarter(),
        )
        db.session.add(metrics)

        admin_log_note = CustomerNote(
            customer_id=customer.id,
            author_user_id=payload.get("_actor_user_id"),
            content=f"Customer created by admin user #{payload.get('_actor_user_id')}",
        )
        db.session.add(admin_log_note)

        db.session.commit()

        return _serialize_customer(customer), None, 201
    except Exception:
        db.session.rollback()
        return None, {"error": "Could not create customer"}, 500


def update_customer(customer_id, payload):
    customer = Customer.query.get(customer_id)
    if not customer:
        return None, {"error": "Customer not found"}, 404

    name = _clean(payload.get("name"))
    email = _normalize_email(payload.get("email"))
    phone = _clean(payload.get("phone"))
    gender = _clean(payload.get("gender"))
    country = _clean(payload.get("country"))
    city = _clean(payload.get("city"))

    if not name or not email:
        return None, {"error": "name and email are required"}, 400

    if not _is_valid_email(email):
        return None, {"error": "Invalid email"}, 400

    existing = Customer.query.filter_by(email=email).first()
    if existing and existing.id != customer.id:
        return None, {"error": "Email already exists"}, 409

    age, age_error = _parse_age(payload.get("age"))
    if age_error:
        return None, age_error, 400

    try:
        customer.name = name
        customer.email = email
        if customer.user:
            customer.user.email = email
        customer.phone = phone or None
        customer.age = age
        customer.gender = gender or None
        customer.country = country or None
        customer.city = city or None
        if customer.user and customer.signup_quarter and customer.user.signup_quarter != customer.signup_quarter:
            customer.user.signup_quarter = customer.signup_quarter

        db.session.commit()
        return _serialize_customer(customer), None, 200
    except Exception:
        db.session.rollback()
        return None, {"error": "Could not update customer"}, 500


def deactivate_customer(customer_id):
    customer = Customer.query.get(customer_id)
    if not customer:
        return None, {"error": "Customer not found"}, 404

    try:
        customer.churned = True
        customer.subscription_status = "inactive"

        if customer.metrics:
            customer.metrics.churned = True

        db.session.commit()
        return _serialize_customer(customer), None, 200
    except Exception:
        db.session.rollback()
        return None, {"error": "Could not deactivate customer"}, 500


def reactivate_customer(customer_id):
    customer = Customer.query.get(customer_id)
    if not customer:
        return None, {"error": "Customer not found"}, 404

    try:
        customer.churned = False
        customer.subscription_status = "active"

        if customer.metrics:
            customer.metrics.churned = False

        db.session.commit()
        return _serialize_customer(customer), None, 200
    except Exception:
        db.session.rollback()
        return None, {"error": "Could not reactivate customer"}, 500


def delete_customer(customer_id):
    customer = Customer.query.get(customer_id)
    if not customer:
        return {"error": "Customer not found"}, 404

    try:
        ContactLog.query.filter_by(customer_id=customer.id).delete(synchronize_session=False)
        Message.query.filter_by(customer_id=customer.id).delete(synchronize_session=False)
        Meeting.query.filter_by(customer_id=customer.id).delete(synchronize_session=False)
        CustomerMetrics.query.filter_by(customer_id=customer.id).delete(synchronize_session=False)

        user_id = customer.user_id
        db.session.delete(customer)
        db.session.flush()

        linked_customer = Customer.query.filter_by(user_id=user_id).first()
        if not linked_customer:
            user = User.query.get(user_id)
            if user:
                db.session.delete(user)

        db.session.commit()
        return {"message": "Customer deleted"}, 200
    except Exception:
        db.session.rollback()
        return {"error": "Could not delete customer"}, 500
