from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models import User
from app.services.communication_service import send_bulk_email, send_single_email

admin_email_bp = Blueprint('admin_email', __name__)


@admin_email_bp.route('/send-bulk', methods=['POST'])
@jwt_required()
def send_bulk():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403

    result, error, status = send_bulk_email(user, request.get_json() or {})
    if error:
        return jsonify(error), status
    return jsonify(result), status


@admin_email_bp.route('/send-single', methods=['POST'])
@jwt_required()
def send_single():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({'error': 'Unauthorized'}), 403

    result, error, status = send_single_email(user, request.get_json() or {})
    if error:
        return jsonify(error), status
    return jsonify(result), status
