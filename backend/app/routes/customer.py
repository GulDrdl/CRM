from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models import User
from app.services.customer_portal_service import (
    register_customer,
    customer_login,
    customer_logout,
    get_customer_dashboard,
    update_customer_profile,
    change_customer_password,
    forgot_password,
    reset_password,
    create_support_message,
    COUNTRY_RULES,
    ALLOWED_GENDERS,
)
from app.utils.jwt_utils import generate_token


customer_bp = Blueprint('customer', __name__)


def _get_customer_user_or_403():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'customer':
        return None, (jsonify({'error': 'Forbidden'}), 403)
    return user, None


@customer_bp.route('/auth/register', methods=['POST'])
def customer_register_route():
    payload = request.get_json() or {}
    result, error, status = register_customer(payload)
    if error:
        return jsonify(error), status
    return jsonify(result), status


@customer_bp.route('/auth/login', methods=['POST'])
def customer_login_route():
    payload = request.get_json() or {}
    identifier = payload.get('identifier') or payload.get('email') or payload.get('username')
    password = payload.get('password')
    if not identifier or not password:
        return jsonify({'error': 'identifier and password are required'}), 400

    result, error, status = customer_login(identifier, password)
    if error:
        return jsonify(error), status
    return jsonify(result), status


@customer_bp.route('/auth/logout', methods=['POST'])
@jwt_required()
def customer_logout_route():
    user, error_response = _get_customer_user_or_403()
    if error_response:
        return error_response

    result, status = customer_logout(user)
    return jsonify(result), status


@customer_bp.route('/auth/forgot-password', methods=['POST'])
def customer_forgot_password_route():
    result, status = forgot_password(request.get_json() or {})
    return jsonify(result), status


@customer_bp.route('/auth/reset-password', methods=['POST'])
def customer_reset_password_route():
    result, status = reset_password(request.get_json() or {})
    return jsonify(result), status


@customer_bp.route('/profile', methods=['GET'])
@jwt_required()
def customer_profile_route():
    user, error_response = _get_customer_user_or_403()
    if error_response:
        return error_response

    dashboard, error, status = get_customer_dashboard(user)
    if error:
        return jsonify(error), status
    return jsonify(dashboard.get('profile', {})), 200


@customer_bp.route('/profile', methods=['PUT'])
@jwt_required()
def customer_update_profile_route():
    user, error_response = _get_customer_user_or_403()
    if error_response:
        return error_response

    result, error, status = update_customer_profile(user, request.get_json() or {})
    if error:
        return jsonify(error), status
    # Backward-compatible response shape for existing clients.
    if isinstance(result, dict) and 'profile' in result:
        return jsonify(result['profile']), status
    return jsonify(result), status


@customer_bp.route('/update', methods=['PUT'])
@jwt_required()
def customer_update_route():
    user, error_response = _get_customer_user_or_403()
    if error_response:
        return error_response

    result, error, status = update_customer_profile(user, request.get_json() or {})
    if error:
        return jsonify(error), status

    response = result if isinstance(result, dict) else {'profile': result}

    if response.get('email_changed'):
        response['token'] = generate_token(str(user.id), user.role, user.email)

    return jsonify(response), status


@customer_bp.route('/change-password', methods=['PUT'])
@jwt_required()
def customer_change_password_route():
    user, error_response = _get_customer_user_or_403()
    if error_response:
        return error_response

    result, status = change_customer_password(user, request.get_json() or {})
    return jsonify(result), status


@customer_bp.route('/support', methods=['POST'])
@jwt_required()
def customer_support_route():
    user, error_response = _get_customer_user_or_403()
    if error_response:
        return error_response

    result, error, status = create_support_message(user, request.get_json() or {})
    if error:
        return jsonify(error), status
    return jsonify(result), status


@customer_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def customer_dashboard_route():
    user, error_response = _get_customer_user_or_403()
    if error_response:
        return error_response

    dashboard, error, status = get_customer_dashboard(user)
    if error:
        return jsonify(error), status
    return jsonify(dashboard), status


@customer_bp.route('/meta/registration-options', methods=['GET'])
def customer_registration_options_route():
    countries = []
    for country, data in COUNTRY_RULES.items():
        countries.append({
            'name': country,
            'code': data['code'],
            'cities': data['cities'],
            'phone_hint': f"{data['code']}XXXXXXXXXX",
        })

    return jsonify({
        'genders': sorted(ALLOWED_GENDERS),
        'countries': countries,
    }), 200
