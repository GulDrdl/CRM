"""
KPI Snapshot Service (Optimized & Corrected)
Calculates comprehensive KPI metrics from customer data
"""

from datetime import datetime
from sqlalchemy import func
from app import db
from app.models import Customer


def _safe_avg(value):
    return float(value or 0)


def _safe_sum(value):
    return float(value or 0)


def get_kpi_snapshot():
    """
    Calculate KPI snapshot using optimized single-query approach
    """

    # Single query for main metrics
    metrics = db.session.query(
        func.count(Customer.id),
        func.avg(Customer.avg_login_frequency),
        func.avg(Customer.avg_session_duration),
        func.avg(Customer.avg_pages_per_session),
        func.avg(Customer.mobile_usage_percent),
        func.sum(Customer.total_purchases),
        func.sum(Customer.total_orders),
        func.avg(Customer.discount_rate),
        func.avg(Customer.cart_abandonment_rate),
        func.avg(Customer.churn_risk_score),
        func.avg(Customer.email_open_rate),
        func.avg(Customer.email_click_rate),
        func.avg(Customer.support_tickets),
        func.avg(Customer.product_reviews),
        func.avg(Customer.social_engagement_count),
    ).one()

    total_customers = metrics[0] or 0

    if total_customers == 0:
        return {
            "timestamp": datetime.utcnow().isoformat(),
            "total_customers": 0,
            "activity_metrics": {},
            "sales_metrics": {},
            "loyalty_metrics": {},
            "segment_analytics": {}
        }
    
    churned_customers = db.session.query(func.count(Customer.id)).filter(
        Customer.churned == True
    ).scalar() or 0

    total_revenue = db.session.query(
        func.sum(Customer.total_purchases)
    ).scalar() or 0

    activity_metrics = {
        "avg_login_frequency": _safe_avg(metrics[1]),
        "avg_session_duration": _safe_avg(metrics[2]),
        "avg_pages_per_session": _safe_avg(metrics[3]),
        "mobile_usage_percent": _safe_avg(metrics[4]),
    }

    sales_metrics = {
        "total_revenue": _safe_sum(total_revenue),
        "total_orders_placed": _safe_sum(metrics[6]),
        "avg_discount_rate": _safe_avg(metrics[7]),
        "avg_cart_abandonment_rate": _safe_avg(metrics[8]),
    }

    loyalty_metrics = {
        "avg_churn_risk_score": _safe_avg(metrics[9]),
        "churned_customers": churned_customers,
        "churn_rate_percent": (churned_customers / total_customers) * 100,
        "avg_email_open_rate": _safe_avg(metrics[10]),
        "avg_email_click_rate": _safe_avg(metrics[11]),
        "avg_support_tickets": _safe_avg(metrics[12]),
        "avg_product_reviews": _safe_avg(metrics[13]),
        "avg_social_engagement": _safe_avg(metrics[14]),
    }

    segment_analytics = {
        "by_country": _get_segment_by_field("country"),
        "by_gender": _get_segment_by_field("gender"),
        "by_segment": _get_segment_by_field("segment_name"),
    }

    return {
        "timestamp": datetime.utcnow().isoformat(),
        "total_customers": total_customers,
        "activity_metrics": activity_metrics,
        "sales_metrics": sales_metrics,
        "loyalty_metrics": loyalty_metrics,
        "segment_analytics": segment_analytics,
    }


def _get_segment_by_field(field_name):
    """
    Group KPI metrics by any field (country, gender, segment_name)
    """

    field = getattr(Customer, field_name)

    query = db.session.query(
        field.label("segment"),
        func.count(Customer.id),
        func.sum(Customer.total_purchases),
        func.avg(Customer.churn_risk_score),
    ).group_by(field).order_by(func.count(Customer.id).desc()).all()

    result = []

    for row in query:
        if row[0]:
            result.append({
                "segment": row[0],
                "customer_count": row[1] or 0,
                "total_revenue": _safe_sum(row[2]),
                "avg_churn_risk": _safe_avg(row[3]),
            })

    return result
