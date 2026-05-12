from flask import Blueprint, request, jsonify
from app.services.auth_service import authenticate_user
from app.services.customer_portal_service import register_customer

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json() or {}
    result, error, status = register_customer(data)
    if error:
        return jsonify(error), status
    return jsonify(result), status

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    identifier = data.get('identifier') or data.get('username') or data.get('email')
    password = data.get('password')
    expected_role = data.get('role')

    if not identifier or not password:
        return jsonify({"error": "identifier and password are required"}), 400

    token, user = authenticate_user(identifier, password, expected_role=expected_role)
    if not token and expected_role:
        # Fallback to credential-only auth to avoid false negatives from role toggle mismatch.
        token, user = authenticate_user(identifier, password, expected_role=None)

    if token:
        return jsonify({
            "token": token,
            "user": {
                "id": user.id,
                "username": user.username,
                "email": user.email,
                "role": user.role,
            }
        }), 200
    return jsonify({"error": "Invalid credentials"}), 401