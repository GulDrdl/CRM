import csv
import re
from pathlib import Path
from werkzeug.security import generate_password_hash

from app import db
from app.models import Customer, User


def _clean(value):
    if value is None:
        return ""
    return str(value).strip()


def _normalize_email(email):
    return _clean(email).lower()


def _is_valid_email(email):
    return bool(re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email))


def _safe_username(seed):
    base = re.sub(r"[^a-zA-Z0-9_.-]", "_", seed or "customer")
    base = base.strip("_.-") or "customer"
    return base[:60]


def _to_int(value):
    value = _clean(value)
    if not value:
        return None
    try:
        return int(float(value))
    except ValueError:
        return None


def _to_float(value):
    value = _clean(value)
    if not value:
        return None
    try:
        return float(value)
    except ValueError:
        return None


def _unique_username(base_username, reserved_usernames):
    candidate = _safe_username(base_username)
    idx = 1
    while candidate in reserved_usernames:
        suffix = f"_{idx}"
        candidate = f"{_safe_username(base_username)[: max(1, 60 - len(suffix))]}{suffix}"
        idx += 1
    reserved_usernames.add(candidate)
    return candidate


def import_customers_from_csv(file_path, update_existing=False, dry_run=False):
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"CSV bulunamadı: {file_path}")

    summary = {
        "total_rows": 0,
        "created_user": 0,
        "created_customer": 0,
        "updated_customer": 0,
        "skipped": 0,
        "failed": 0,
        "errors": [],
    }

    required_columns = {"name", "email", "phone"}

    existing_usernames = {u[0] for u in db.session.query(User.username).all()}
    existing_customers = {
        (c.email or "").lower(): c for c in Customer.query.all() if c.email
    }
    default_password_hash = generate_password_hash("ChangeMe123!")
    batch_size = 1000
    pending_writes = 0

    with path.open("r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        headers = set(reader.fieldnames or [])
        missing = required_columns - headers
        if missing:
            raise ValueError(f"CSV kolonları eksik: {', '.join(sorted(missing))}")

        seen_emails = set()

        for line_no, row in enumerate(reader, start=2):
            summary["total_rows"] += 1

            name = _clean(row.get("name"))
            email = _normalize_email(row.get("email"))
            phone = _clean(row.get("phone"))
            age = _to_int(row.get("Age"))
            gender = _clean(row.get("Gender"))
            country = _clean(row.get("Country"))
            city = _clean(row.get("City"))
            membership_years = _to_float(row.get("Membership_Years"))
            churned = _clean(row.get("Churned"))
            subscription_status = "canceled" if churned == "1" else "active"
            
            # Activity Metrics
            avg_login_frequency = _to_float(row.get("Login_Frequency")) or 0
            avg_session_duration = _to_float(row.get("Session_Duration_Avg")) or 0
            avg_pages_per_session = _to_float(row.get("Pages_Per_Session")) or 0
            mobile_usage_percent = _to_float(row.get("Mobile_App_Usage")) or 0
            
            # Sales/Revenue Metrics
            total_purchases = _to_float(row.get("Total_Purchases")) or 0
            total_orders = _to_int(row.get("Total_Purchases")) or 0
            discount_rate = _to_float(row.get("Discount_Usage_Rate")) or 0
            cart_abandonment_rate = _to_float(row.get("Cart_Abandonment_Rate")) or 0
            
            # Loyalty Metrics
            churn_risk_score = 100 if churned == "1" else 0
            email_open_rate = _to_float(row.get("Email_Open_Rate")) or 0
            email_click_rate = 0  # Not in CSV
            support_tickets = _to_int(row.get("Customer_Service_Calls")) or 0
            product_reviews = _to_int(row.get("Product_Reviews_Written")) or 0
            social_engagement_count = _to_int(row.get("Social_Media_Engagement_Score")) or 0
            
            # Signup & Campaign
            signup_quarter = _clean(row.get("Signup_Quarter")) or None
            campaign_source = _clean(row.get("Campaign_Source")) or "organic"
            preferred_channel = "email"  # Default

            if not name or not email:
                summary["failed"] += 1
                summary["errors"].append(f"Satır {line_no}: name/email zorunlu")
                continue

            if not _is_valid_email(email):
                summary["failed"] += 1
                summary["errors"].append(f"Satır {line_no}: geçersiz email -> {email}")
                continue

            if email in seen_emails:
                summary["skipped"] += 1
                continue
            seen_emails.add(email)

            customer = existing_customers.get(email)

            if customer:
                if not update_existing:
                    summary["skipped"] += 1
                    continue

                if not dry_run:
                    customer.name = name
                    customer.phone = phone or customer.phone
                    customer.age = age
                    customer.gender = gender or customer.gender
                    customer.country = country or customer.country
                    customer.city = city or customer.city
                    customer.membership_years = membership_years
                    customer.subscription_status = subscription_status
                    # Activity Metrics
                    customer.avg_login_frequency = avg_login_frequency
                    customer.avg_session_duration = avg_session_duration
                    customer.avg_pages_per_session = avg_pages_per_session
                    customer.mobile_usage_percent = mobile_usage_percent
                    # Sales/Revenue Metrics
                    customer.total_purchases = total_purchases
                    customer.total_orders = total_orders
                    customer.discount_rate = discount_rate
                    customer.cart_abandonment_rate = cart_abandonment_rate
                    # Loyalty Metrics
                    customer.churn_risk_score = churn_risk_score
                    customer.churned = churned == "1"
                    customer.email_open_rate = email_open_rate
                    customer.email_click_rate = email_click_rate
                    customer.support_tickets = support_tickets
                    customer.product_reviews = product_reviews
                    customer.social_engagement_count = social_engagement_count
                    # Signup & Campaign
                    customer.signup_quarter = signup_quarter
                    customer.campaign_source = campaign_source
                    customer.preferred_channel = preferred_channel
                    pending_writes += 1
                summary["updated_customer"] += 1
                if not dry_run and pending_writes >= batch_size:
                    db.session.commit()
                    pending_writes = 0
                continue

            username_seed = _clean(row.get("username")) or email.split("@")[0]
            username = _unique_username(username_seed, existing_usernames)
            raw_password = _clean(row.get("password"))

            if dry_run:
                summary["created_user"] += 1
                summary["created_customer"] += 1
                continue

            try:
                user = User(username=username)
                if raw_password:
                    user.set_password(raw_password)
                else:
                    user.password_hash = default_password_hash
                db.session.add(user)
                db.session.flush()

                new_customer = Customer(
                    user_id=user.id,
                    name=name,
                    email=email,
                    phone=phone,
                    age=age,
                    gender=gender,
                    country=country,
                    city=city,
                    membership_years=membership_years,
                    subscription_status=subscription_status,
                    # Activity Metrics
                    avg_login_frequency=avg_login_frequency,
                    avg_session_duration=avg_session_duration,
                    avg_pages_per_session=avg_pages_per_session,
                    mobile_usage_percent=mobile_usage_percent,
                    # Sales/Revenue Metrics
                    total_purchases=total_purchases,
                    total_orders=total_orders,
                    discount_rate=discount_rate,
                    cart_abandonment_rate=cart_abandonment_rate,
                    # Loyalty Metrics
                    churn_risk_score=churn_risk_score,
                    churned=churned == "1",
                    email_open_rate=email_open_rate,
                    email_click_rate=email_click_rate,
                    support_tickets=support_tickets,
                    product_reviews=product_reviews,
                    social_engagement_count=social_engagement_count,
                    # Signup & Campaign
                    signup_quarter=signup_quarter,
                    campaign_source=campaign_source,
                    preferred_channel=preferred_channel,
                )
                db.session.add(new_customer)
                existing_customers[email] = new_customer

                pending_writes += 1
                if pending_writes >= batch_size:
                    db.session.commit()
                    pending_writes = 0

                summary["created_user"] += 1
                summary["created_customer"] += 1
            except Exception as exc:
                db.session.rollback()
                pending_writes = 0
                summary["failed"] += 1
                summary["errors"].append(f"Satır {line_no}: {exc}")

    if dry_run:
        db.session.rollback()
    elif pending_writes > 0:
        db.session.commit()

    return summary
