"""
Customer Segmentation Service
Segments customers based on behavioral and demographic attributes
"""
from datetime import datetime
from sqlalchemy import func, and_, case
from app import db
from app.models import Customer


def _safe_avg(value):
    return float(value or 0)


def _safe_sum(value):
    return float(value or 0)


def calculate_segments():
    """
    Calculate and assign segments to all customers.
    Updates Customer.segment_name and Customer.segment_category.
    """
    customers = db.session.query(Customer).all()
    
    if not customers:
        return {"total": 0, "segmented": 0, "segments": {}}
    
    # Calculate percentiles for value-based segmentation using total purchases
    all_value = [c.total_purchases or 0 for c in customers]
    all_value.sort()
    value_75 = all_value[int(len(all_value) * 0.75)] if all_value else 1000
    value_25 = all_value[int(len(all_value) * 0.25)] if all_value else 500
    
    # Calculate medians for activity-based segmentation
    all_login_freq = [c.avg_login_frequency or 0 for c in customers]
    all_login_freq.sort()
    median_login = all_login_freq[len(all_login_freq) // 2] if all_login_freq else 5
    
    all_session_dur = [c.avg_session_duration or 0 for c in customers]
    all_session_dur.sort()
    median_session = all_session_dur[len(all_session_dur) // 2] if all_session_dur else 5
    
    # Calculate medians for purchase
    all_purchases = [c.total_purchases or 0 for c in customers]
    all_purchases.sort()
    median_purchase = all_purchases[len(all_purchases) // 2] if all_purchases else 5
    
    segment_counts = {}
    segmented_count = 0
    
    for customer in customers:
        # Determine Value Level
        value = _safe_avg(customer.total_purchases)
        if value >= value_75:
            value_level = "High"
        elif value >= value_25:
            value_level = "Mid"
        else:
            value_level = "Low"
        
        # Determine Loyalty Level
        if customer.churned:
            loyalty_level = "Churned"
            segment_name = "Churned Customer"
            segment_category = "Inactive"
        else:
            churn_risk = _safe_avg(customer.churn_risk_score)
            email_open = _safe_avg(customer.email_open_rate)
            
            if churn_risk > 60 or email_open < 30:
                loyalty_level = "At-Risk"
            elif churn_risk < 30 and email_open > 50:
                loyalty_level = "Loyal"
            else:
                loyalty_level = "Moderate"
        
        # Determine Activity Level
        login_freq = _safe_avg(customer.avg_login_frequency)
        session_dur = _safe_avg(customer.avg_session_duration)
        
        if login_freq > median_login and session_dur > median_session:
            activity_level = "Active"
        elif login_freq < (median_login * 0.5) or session_dur < (median_session * 0.5):
            activity_level = "Inactive"
        else:
            activity_level = "Moderate"
        
        # Assign Final Segment (9-segment model)
        if customer.churned:
            segment_name = "Churned Customer"
            segment_category = "Inactive"
        elif value_level == "High":
            if loyalty_level == "Loyal":
                if activity_level == "Active":
                    segment_name = "High-Value Loyal"
                    segment_category = "High-Value"
                else:
                    segment_name = "High-Value Loyal (Low Activity)"
                    segment_category = "High-Value"
            elif loyalty_level == "At-Risk":
                segment_name = "High-Value At-Risk"
                segment_category = "At-Risk"
            else:
                segment_name = "High-Value Moderate"
                segment_category = "High-Value"
        elif value_level == "Mid":
            if loyalty_level == "Loyal" and activity_level == "Active":
                segment_name = "Growing Customer"
                segment_category = "Growth"
            elif activity_level == "Active" and _safe_avg(customer.total_purchases) < median_purchase:
                segment_name = "Engaged Browser"
                segment_category = "Growth"
            elif loyalty_level == "At-Risk":
                segment_name = "At-Risk Customer"
                segment_category = "At-Risk"
            else:
                segment_name = "Passive Customer"
                segment_category = "Maintenance"
        else:  # Low Value
            if loyalty_level == "Loyal":
                segment_name = "Budget Shopper"
                segment_category = "Growth"
            elif loyalty_level == "At-Risk":
                segment_name = "At-Risk Customer"
                segment_category = "At-Risk"
            else:
                segment_name = "Dormant Account"
                segment_category = "Inactive"
        
        # Update customer
        customer.segment_name = segment_name
        customer.segment_category = segment_category
        
        # Count segment
        if segment_name not in segment_counts:
            segment_counts[segment_name] = 0
        segment_counts[segment_name] += 1
        segmented_count += 1
    
    # Commit all changes
    db.session.commit()
    
    return {
        "total": len(customers),
        "segmented": segmented_count,
        "segments": segment_counts,
        "segment_distribution": {
            name: {"count": count, "percentage": (count / len(customers) * 100)}
            for name, count in sorted(segment_counts.items(), key=lambda x: x[1], reverse=True)
        }
    }


def get_segment_analytics():
    """
    Get analytics for each segment: count, avg metrics, distribution
    """
    segments = db.session.query(
        Customer.segment_name,
        Customer.segment_category,
        func.count(Customer.id).label("customer_count"),
        func.avg(Customer.total_purchases).label("avg_purchases"),
        func.avg(Customer.churn_risk_score).label("avg_churn_risk"),
        func.avg(Customer.email_open_rate).label("avg_email_open"),
        func.avg(Customer.avg_login_frequency).label("avg_login_freq"),
        func.sum(Customer.total_purchases).label("total_revenue"),
    ).group_by(Customer.segment_name, Customer.segment_category).all()
    
    result = []
    for seg in segments:
        result.append({
            "segment_name": seg.segment_name or "Unassigned",
            "segment_category": seg.segment_category or "Unknown",
            "customer_count": seg.customer_count or 0,
            "avg_total_purchases": _safe_avg(seg.avg_purchases),
            "avg_churn_risk": _safe_avg(seg.avg_churn_risk),
            "avg_email_open_rate": _safe_avg(seg.avg_email_open),
            "avg_login_frequency": _safe_avg(seg.avg_login_freq),
            "total_segment_revenue": _safe_sum(seg.total_revenue),
        })
    
    # Sort by customer count
    result.sort(key=lambda x: x["customer_count"], reverse=True)
    
    return result


def get_demographic_segments():
    """
    Get demographic breakdowns: age groups, gender, country
    """
    # Age groups
    age_segments = db.session.query(
        case(
            (Customer.age < 30, "18-29 (Genç)"),
            (Customer.age < 50, "30-49 (Orta)"),
            (Customer.age >= 50, "50+ (Yaşlı)"),
            else_="Bilinmiyor"
        ).label("age_group"),
        func.count(Customer.id).label("count"),
        func.avg(Customer.total_purchases).label("avg_total_purchases"),
    ).group_by("age_group").all()
    
    # Gender
    gender_segments = db.session.query(
        Customer.gender,
        func.count(Customer.id).label("count"),
        func.avg(Customer.total_purchases).label("avg_total_purchases"),
    ).group_by(Customer.gender).all()
    
    # Country (top 10)
    country_segments = db.session.query(
        Customer.country,
        func.count(Customer.id).label("count"),
        func.avg(Customer.total_purchases).label("avg_total_purchases"),
    ).group_by(Customer.country).order_by(
        func.count(Customer.id).desc()
    ).limit(10).all()
    
    return {
        "age_groups": [
            {
                "group": seg.age_group or "Unknown",
                "customer_count": seg.count or 0,
                "avg_total_purchases": _safe_avg(seg.avg_total_purchases)
            }
            for seg in age_segments
        ],
        "genders": [
            {
                "gender": seg.gender or "Unknown",
                "customer_count": seg.count or 0,
                "avg_total_purchases": _safe_avg(seg.avg_total_purchases)
            }
            for seg in gender_segments
        ],
        "top_countries": [
            {
                "country": seg.country or "Unknown",
                "customer_count": seg.count or 0,
                "avg_total_purchases": _safe_avg(seg.avg_total_purchases)
            }
            for seg in country_segments
        ]
    }


def update_customer_segments():
    """Legacy function - calls new calculate_segments"""
    return calculate_segments()