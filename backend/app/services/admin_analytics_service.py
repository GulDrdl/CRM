from math import sqrt

from sqlalchemy import func

from app import db
from app.models import Customer


def _base_customer_query(country=None, gender=None, signup_quarter=None):
    query = Customer.query
    if country:
        query = query.filter(Customer.country == country)
    if gender:
        query = query.filter(func.lower(func.trim(Customer.gender)) == gender.strip().lower())
    if signup_quarter:
        query = query.filter(Customer.signup_quarter == signup_quarter)
    return query


def _load_customers(country=None, gender=None, signup_quarter=None):
    return _base_customer_query(country, gender, signup_quarter).all()


def _normalize_distinct(values, key_transform=lambda x: x, display_transform=lambda x: x):
    deduped = {}
    for value in values:
        if value is None:
            continue
        cleaned = str(value).strip()
        if not cleaned:
            continue
        key = key_transform(cleaned)
        if key not in deduped:
            deduped[key] = display_transform(cleaned)
    return sorted(deduped.values(), key=lambda x: x.lower())


def _safe_float(value, default=0.0):
    try:
        return float(value if value is not None else default)
    except (TypeError, ValueError):
        return float(default)


def _pearson_correlation(xs, ys):
    n = len(xs)
    if n < 2:
        return 0.0

    mean_x = sum(xs) / n
    mean_y = sum(ys) / n
    num = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
    den_x = sum((x - mean_x) ** 2 for x in xs)
    den_y = sum((y - mean_y) ** 2 for y in ys)
    den = sqrt(den_x * den_y)
    if not den:
        return 0.0
    return num / den


def _linear_regression(xs, ys):
    n = len(xs)
    if n < 2:
        x = xs[0] if xs else 0.0
        y = ys[0] if ys else 0.0
        return {
            'slope': 0.0,
            'intercept': y,
            'r': 0.0,
            'r_squared': 0.0,
            'n': n,
            'min_x': x,
            'max_x': x,
            'line_points': [{'x': x, 'y': y}, {'x': x, 'y': y}],
        }

    mean_x = sum(xs) / n
    mean_y = sum(ys) / n
    ss_xx = sum((x - mean_x) ** 2 for x in xs)
    ss_xy = sum((x - mean_x) * (y - mean_y) for x, y in zip(xs, ys))
    slope = (ss_xy / ss_xx) if ss_xx else 0.0
    intercept = mean_y - slope * mean_x
    r = _pearson_correlation(xs, ys)
    min_x = min(xs)
    max_x = max(xs)
    line_points = [
        {'x': min_x, 'y': intercept + slope * min_x},
        {'x': max_x, 'y': intercept + slope * max_x},
    ]
    return {
        'slope': round(slope, 6),
        'intercept': round(intercept, 6),
        'r': round(r, 6),
        'r_squared': round(r * r, 6),
        'n': n,
        'min_x': round(min_x, 6),
        'max_x': round(max_x, 6),
        'line_points': line_points,
    }


def _percentile(sorted_values, p):
    if not sorted_values:
        return 0.0
    if len(sorted_values) == 1:
        return float(sorted_values[0])

    pos = (len(sorted_values) - 1) * p
    lower = int(pos)
    upper = min(lower + 1, len(sorted_values) - 1)
    weight = pos - lower
    return sorted_values[lower] * (1 - weight) + sorted_values[upper] * weight


def _box_stats(values):
    ordered = sorted(_safe_float(v) for v in values)
    if not ordered:
        return {
            'min': 0.0,
            'q1': 0.0,
            'median': 0.0,
            'q3': 0.0,
            'max': 0.0,
            'iqr': 0.0,
            'lower_bound': 0.0,
            'upper_bound': 0.0,
            'outlier_count': 0,
            'outliers': [],
        }

    q1 = _percentile(ordered, 0.25)
    median = _percentile(ordered, 0.5)
    q3 = _percentile(ordered, 0.75)
    iqr = q3 - q1
    lower_bound = q1 - 1.5 * iqr
    upper_bound = q3 + 1.5 * iqr
    outliers = [v for v in ordered if v < lower_bound or v > upper_bound]
    inlier_values = [v for v in ordered if lower_bound <= v <= upper_bound]
    whisker_min = min(inlier_values) if inlier_values else ordered[0]
    whisker_max = max(inlier_values) if inlier_values else ordered[-1]

    return {
        'min': round(ordered[0], 6),
        'q1': round(q1, 6),
        'median': round(median, 6),
        'q3': round(q3, 6),
        'max': round(ordered[-1], 6),
        'whisker_min': round(whisker_min, 6),
        'whisker_max': round(whisker_max, 6),
        'iqr': round(iqr, 6),
        'lower_bound': round(lower_bound, 6),
        'upper_bound': round(upper_bound, 6),
        'outlier_count': len(outliers),
        'outliers': [round(v, 6) for v in outliers],
    }


def _insight_from_slope(slope, r):
    if slope > 0.0001:
        direction = 'Positive slope suggests discounts are associated with higher purchases.'
    elif slope < -0.0001:
        direction = 'Negative slope suggests discount usage may be mis-targeted or harmful.'
    else:
        direction = 'Flat slope suggests discounts have limited purchase impact.'

    if abs(r) >= 0.7:
        strength = 'Correlation is strong enough for business action.'
    elif abs(r) >= 0.35:
        strength = 'Correlation is moderate and worth segment-level validation.'
    else:
        strength = 'Correlation is weak, so discount policy alone should not drive decisions.'

    return f'{direction} {strength}'


def get_filter_options():
    country_rows = db.session.query(Customer.country).filter(Customer.country.isnot(None)).all()
    gender_rows = db.session.query(Customer.gender).filter(Customer.gender.isnot(None)).all()
    quarter_rows = db.session.query(Customer.signup_quarter).filter(Customer.signup_quarter.isnot(None)).all()

    countries = _normalize_distinct([r[0] for r in country_rows])
    genders = _normalize_distinct(
        [r[0] for r in gender_rows],
        key_transform=lambda x: x.lower(),
        display_transform=lambda x: x.capitalize(),
    )
    signup_quarters = _normalize_distinct([r[0] for r in quarter_rows])

    return {
        'countries': countries,
        'genders': genders,
        'signup_quarters': signup_quarters,
    }


def get_discount_impact(country=None, gender=None, signup_quarter=None):
    customers = _load_customers(country, gender, signup_quarter)

    points = []
    xs = []
    ys = []
    churned_count = 0
    total_purchases_sum = 0.0
    discount_sum = 0.0

    for customer in customers:
        discount_usage_rate = _safe_float(customer.discount_rate)
        total_purchases = _safe_float(customer.total_purchases)
        churned = bool(customer.churned)

        xs.append(discount_usage_rate)
        ys.append(total_purchases)
        total_purchases_sum += total_purchases
        discount_sum += discount_usage_rate
        churned_count += int(churned)

        points.append({
            'customer_id': customer.id,
            'name': customer.name,
            'discount_usage_rate': round(discount_usage_rate, 2),
            'total_purchases': round(total_purchases, 2),
            'churned': churned,
        })

    correlation = round(_pearson_correlation(xs, ys), 6) if xs else 0.0
    regression = _linear_regression(xs, ys) if xs else {
        'slope': 0.0,
        'intercept': 0.0,
        'r': 0.0,
        'r_squared': 0.0,
        'n': 0,
        'min_x': 0.0,
        'max_x': 0.0,
        'line_points': [{'x': 0.0, 'y': 0.0}, {'x': 0.0, 'y': 0.0}],
    }

    return {
        'points': points,
        'aggregated_data': {
            'points_count': len(points),
            'churned_count': churned_count,
            'active_count': len(points) - churned_count,
            'mean_discount_usage_rate': round((discount_sum / len(xs)) if xs else 0.0, 2),
            'mean_total_purchases': round((total_purchases_sum / len(ys)) if ys else 0.0, 2),
        },
        'regression': regression,
        'correlation': correlation,
        'line_points': regression['line_points'],
        'summary': {
            'customers': len(points),
        },
        'insight': _insight_from_slope(regression['slope'], correlation),
    }


def get_ltv_vs_membership(country=None, gender=None, signup_quarter=None):
    customers = _load_customers(country, gender, signup_quarter)

    points = []
    membership_values = []
    ltv_values = []
    churned_count = 0

    for customer in customers:
        membership_years = _safe_float(customer.membership_years)
        # LTV alanı modelde yoksa toplam satın almayı güvenli fallback olarak kullan.
        lifetime_value = _safe_float(getattr(customer, 'lifetime_value', None), _safe_float(customer.total_purchases))
        churned = bool(customer.churned)

        points.append({
            'customer_id': customer.id,
            'name': customer.name,
            'membership_years': round(membership_years, 2),
            'lifetime_value': round(lifetime_value, 2),
            'churned': churned,
        })

        membership_values.append(membership_years)
        ltv_values.append(lifetime_value)
        churned_count += int(churned)

    avg_membership = round((sum(membership_values) / len(membership_values)) if membership_values else 0.0, 2)
    avg_ltv = round((sum(ltv_values) / len(ltv_values)) if ltv_values else 0.0, 2)

    return {
        'points': points,
        'aggregated_data': {
            'points_count': len(points),
            'active_count': len(points) - churned_count,
            'churned_count': churned_count,
            'mean_membership_years': avg_membership,
            'mean_lifetime_value': avg_ltv,
            'max_lifetime_value': round(max(ltv_values), 2) if ltv_values else 0.0,
        },
        'summary': {
            'customers': len(points),
        },
        'insight': (
            'Customers with longer membership typically cluster at higher lifetime value levels. '
            'If churned users appear in long-tenure/high-LTV zone, retention actions should target high-value at-risk accounts first.'
        ),
    }


def get_cart_returns_analysis(country=None, gender=None, signup_quarter=None):
    customers = _load_customers(country, gender, signup_quarter)

    churned_values = []
    active_values = []
    points = []

    for index, customer in enumerate(customers):
        cart_rate = _safe_float(customer.cart_abandonment_rate)
        churned = 1 if bool(customer.churned) else 0
        jitter = ((customer.id * 17) % 9 - 4) * 0.04

        points.append({
            'customer_id': customer.id,
            'name': customer.name,
            'churned': churned,
            'cart_abandonment_rate': round(cart_rate, 2),
            'jitter_x': round(jitter, 3),
        })

        if churned:
            churned_values.append(cart_rate)
        else:
            active_values.append(cart_rate)

    active_stats = _box_stats(active_values)
    churned_stats = _box_stats(churned_values)

    return {
        'points': points,
        'groups': {
            '0': {
                'label': 'Churned = 0',
                'color': 'rgba(37, 99, 235, 0.7)',
                'points': [p for p in points if p['churned'] == 0],
                'box_stats': active_stats,
            },
            '1': {
                'label': 'Churned = 1',
                'color': 'rgba(220, 38, 38, 0.7)',
                'points': [p for p in points if p['churned'] == 1],
                'box_stats': churned_stats,
            },
        },
        'scale': {
            'min': 0,
            'max': 100,
        },
        'summary': {
            'customers': len(points),
            'active_count': len(active_values),
            'churned_count': len(churned_values),
        },
        'insight': (
            'Higher median cart abandonment among churned customers indicates strong churn signal. '
            'A wider interquartile range suggests unstable shopping behavior before churn.'
        ),
    }


def get_session_purchase_gap(country=None, gender=None, signup_quarter=None):
    customers = _load_customers(country, gender, signup_quarter)

    points = []
    sessions = []
    purchases = []

    for customer in customers:
        session_duration = _safe_float(customer.avg_session_duration)
        total_purchases = _safe_float(customer.total_purchases)
        sessions.append(session_duration)
        purchases.append(total_purchases)

        points.append({
            'customer_id': customer.id,
            'name': customer.name,
            'session_duration_avg': round(session_duration, 2),
            'total_purchases': round(total_purchases, 2),
        })

    mean_session = (sum(sessions) / len(sessions)) if sessions else 0.0
    mean_purchases = (sum(purchases) / len(purchases)) if purchases else 0.0

    min_x = min(sessions) if sessions else 0.0
    max_x = max(sessions) if sessions else 0.0
    min_y = min(purchases) if purchases else 0.0
    max_y = max(purchases) if purchases else 0.0

    quadrants = {
        'top_right': [],
        'top_left': [],
        'bottom_left': [],
        'bottom_right': [],
    }

    for point in points:
        x = point['session_duration_avg']
        y = point['total_purchases']
        if x >= mean_session and y >= mean_purchases:
            q = 'top_right'
        elif x < mean_session and y >= mean_purchases:
            q = 'top_left'
        elif x < mean_session and y < mean_purchases:
            q = 'bottom_left'
        else:
            q = 'bottom_right'

        point['quadrant'] = q
        point['critical'] = q == 'bottom_right'
        quadrants[q].append(point)

    return {
        'points': points,
        'means': {
            'session_duration_avg': round(mean_session, 2),
            'total_purchases': round(mean_purchases, 2),
        },
        'bounds': {
            'min_x': round(min_x, 2),
            'max_x': round(max_x, 2),
            'min_y': round(min_y, 2),
            'max_y': round(max_y, 2),
        },
        'quadrants': {
            'top_right': {
                'label': 'Loyal Users',
                'count': len(quadrants['top_right']),
                'points': quadrants['top_right'],
            },
            'top_left': {
                'label': 'Efficient Buyers',
                'count': len(quadrants['top_left']),
                'points': quadrants['top_left'],
            },
            'bottom_left': {
                'label': 'Inactive Users',
                'count': len(quadrants['bottom_left']),
                'points': quadrants['bottom_left'],
            },
            'bottom_right': {
                'label': 'Indecisive Users',
                'count': len(quadrants['bottom_right']),
                'points': quadrants['bottom_right'],
            },
        },
        'summary': {
            'customers': len(points),
            'critical_segment_count': len(quadrants['bottom_right']),
        },
        'insight': (
            'Bottom-right points represent critical indecisive users: long sessions but low purchases. '
            'Top-right users are loyal and top-left users are efficient buyers.'
        ),
    }


def get_support_vs_churn(country=None, gender=None, signup_quarter=None):
    customers = _load_customers(country, gender, signup_quarter)

    def bucket_for_calls(calls):
        value = int(calls or 0)
        if value == 0:
            return '0'
        if value <= 2:
            return '1-2'
        if value <= 5:
            return '3-5'
        return '6+'

    buckets = {
        '0': {'label': '0', 'churned': 0, 'active': 0, 'total': 0, 'calls_sum': 0},
        '1-2': {'label': '1-2', 'churned': 0, 'active': 0, 'total': 0, 'calls_sum': 0},
        '3-5': {'label': '3-5', 'churned': 0, 'active': 0, 'total': 0, 'calls_sum': 0},
        '6+': {'label': '6+', 'churned': 0, 'active': 0, 'total': 0, 'calls_sum': 0},
    }

    points = []
    churn_total = 0
    for customer in customers:
        calls = int(customer.support_tickets or 0)
        churned = bool(customer.churned)
        bucket = bucket_for_calls(calls)

        buckets[bucket]['total'] += 1
        buckets[bucket]['calls_sum'] += calls
        if churned:
            buckets[bucket]['churned'] += 1
            churn_total += 1
        else:
            buckets[bucket]['active'] += 1

        points.append({
            'customer_id': customer.id,
            'name': customer.name,
            'customer_service_calls': calls,
            'churned': churned,
        })

    bucket_rows = []
    for key in ['0', '1-2', '3-5', '6+']:
        row = buckets[key]
        total = row['total']
        row['churn_rate_percent'] = round((row['churned'] / total * 100.0) if total else 0.0, 2)
        row['avg_customer_service_calls'] = round((row['calls_sum'] / total) if total else 0.0, 2)
        bucket_rows.append(row)

    return {
        'points': points,
        'buckets': bucket_rows,
        'aggregated_data': {
            'points_count': len(points),
            'avg_calls_overall': round((sum(int(p['customer_service_calls']) for p in points) / len(points)) if points else 0.0, 2),
            'avg_churn_rate_across_groups': round((sum(float(b['churn_rate_percent']) for b in bucket_rows) / len(bucket_rows)) if bucket_rows else 0.0, 2),
        },
        'summary': {
            'customers': len(points),
            'churned_customers': churn_total,
            'overall_churn_rate_percent': round((churn_total / len(points) * 100.0) if points else 0.0, 2),
        },
        'insight': (
            'Higher customer service call buckets typically align with higher churn ratios. '
            'This metric can be used as a support load and churn risk proxy.'
        ),
    }
