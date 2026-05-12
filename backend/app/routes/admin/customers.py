from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import User, Customer
from app import db
from app.services.admin_customer_service import (
    create_customer_with_metrics,
    get_customer_details,
    get_customer_notes,
    add_customer_note,
    update_customer_note,
    delete_customer_note,
    update_customer,
    deactivate_customer,
    reactivate_customer,
    delete_customer,
)

admin_customers_bp = Blueprint('admin_customers', __name__)


@admin_customers_bp.route('', methods=['POST'])
@jwt_required()
def create_customer():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    payload = request.get_json() or {}
    payload["_actor_user_id"] = user.id
    created_customer, error, status_code = create_customer_with_metrics(payload)
    if error:
        return jsonify(error), status_code

    return jsonify(created_customer), status_code


@admin_customers_bp.route('/<int:customer_id>', methods=['PUT'])
@jwt_required()
def edit_customer(customer_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    payload = request.get_json() or {}
    updated_customer, error, status_code = update_customer(customer_id, payload)
    if error:
        return jsonify(error), status_code

    return jsonify(updated_customer), status_code


@admin_customers_bp.route('/<int:customer_id>/deactivate', methods=['PATCH'])
@jwt_required()
def churn_customer(customer_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    updated_customer, error, status_code = deactivate_customer(customer_id)
    if error:
        return jsonify(error), status_code

    return jsonify(updated_customer), status_code


@admin_customers_bp.route('/<int:customer_id>/reactivate', methods=['PATCH'])
@jwt_required()
def unchurn_customer(customer_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    updated_customer, error, status_code = reactivate_customer(customer_id)
    if error:
        return jsonify(error), status_code

    return jsonify(updated_customer), status_code


@admin_customers_bp.route('/<int:customer_id>', methods=['DELETE'])
@jwt_required()
def remove_customer(customer_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    result, status_code = delete_customer(customer_id)
    return jsonify(result), status_code


@admin_customers_bp.route('/<int:customer_id>', methods=['GET'])
@jwt_required()
def get_customer(customer_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    customer, error, status_code = get_customer_details(customer_id)
    if error:
        return jsonify(error), status_code

    return jsonify(customer), status_code


@admin_customers_bp.route('/<int:customer_id>/notes', methods=['GET'])
@jwt_required()
def list_customer_notes(customer_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    notes, error, status_code = get_customer_notes(customer_id)
    if error:
        return jsonify(error), status_code

    return jsonify(notes), status_code


@admin_customers_bp.route('/<int:customer_id>/notes', methods=['POST'])
@jwt_required()
def create_customer_note(customer_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    payload = request.get_json() or {}
    note, error, status_code = add_customer_note(customer_id, user.id, payload)
    if error:
        return jsonify(error), status_code

    return jsonify(note), status_code


@admin_customers_bp.route('/<int:customer_id>/notes/<int:note_id>', methods=['PUT'])
@jwt_required()
def edit_customer_note(customer_id, note_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    payload = request.get_json() or {}
    note, error, status_code = update_customer_note(customer_id, note_id, payload)
    if error:
        return jsonify(error), status_code

    return jsonify(note), status_code


@admin_customers_bp.route('/<int:customer_id>/notes/<int:note_id>', methods=['DELETE'])
@jwt_required()
def remove_customer_note(customer_id, note_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    result, status_code = delete_customer_note(customer_id, note_id)
    return jsonify(result), status_code

@admin_customers_bp.route('', methods=['GET'])
@jwt_required()
def get_customers():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    status = request.args.get('status')
    query_text = request.args.get('q', '').strip().lower()
    lite = request.args.get('lite') == '1'
    page = max(1, int(request.args.get('page', 1)))
    page_size = min(100, max(1, int(request.args.get('page_size', 10))))

    query = Customer.query

    if status == 'active':
        query = query.filter(Customer.churned.is_(False))
    elif status == 'inactive':
        query = query.filter(
            db.or_(
                Customer.churned.is_(True),
                Customer.subscription_status.in_(['inactive', 'canceled'])
            )
        )
    if query_text:
        like_q = f"%{query_text}%"
        query = query.filter(
            db.or_(
                Customer.name.ilike(like_q),
                Customer.email.ilike(like_q),
                Customer.phone.ilike(like_q),
            )
        )

    if lite:
        total = query.count()
        total_pages = max(1, (total + page_size - 1) // page_size)
        customers = query.order_by(Customer.id.asc()).offset((page - 1) * page_size).limit(page_size).all()

        items = []
        for c in customers:
            items.append({
                "id": c.id,
                "name": c.name,
                "email": c.email,
                "phone": c.phone,
                "age": c.age,
                "gender": c.gender,
                "country": c.country,
                "city": c.city,
                "membership_years": c.membership_years,
                "segment": c.segment,
                "segment_name": c.segment_name,
                "segment_category": c.segment_category,
                "subscription_status": c.subscription_status,
                "plan": None,
                "total_purchase": None,
                "total_purchases": c.total_purchases,
                "avg_login_frequency": c.avg_login_frequency,
                "avg_session_duration": c.avg_session_duration,
                "total_session_duration_minutes": getattr(c, 'total_session_duration_minutes', 0),
            })

        return jsonify({
            "items": items,
            "total": total,
            "page": page,
            "page_size": page_size,
            "total_pages": total_pages
        }), 200

    customers = query.all()

    result = []
    for c in customers:
        result.append({
            "id": c.id,
            "name": c.name,
            "email": c.email,
            "phone": c.phone,
            "age": c.age,
            "gender": c.gender,
            "country": c.country,
            "city": c.city,
            "membership_years": c.membership_years,
            "segment": c.segment,
            "subscription_status": c.subscription_status,
            "plan": None,
            "total_purchase": c.total_purchase,
            "avg_login_frequency": c.avg_login_frequency,
            "avg_session_duration": c.avg_session_duration,
            "total_session_duration_minutes": getattr(c, 'total_session_duration_minutes', 0),
        })

    return jsonify(result), 200