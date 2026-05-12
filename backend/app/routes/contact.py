from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models import User
from app.services.communication_service import send_customer_contact_email

contact_bp = Blueprint('contact', __name__)


@contact_bp.route('/send', methods=['POST'])
@jwt_required()
def send_contact_message():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'customer':
        return jsonify({'error': 'Forbidden'}), 403

    result, error, status = send_customer_contact_email(user, request.get_json() or {})
    if error:
        return jsonify(error), status
    return jsonify(result), status
