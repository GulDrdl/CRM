from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import User
from app import db

admin_users_bp = Blueprint('admin_users', __name__)

@admin_users_bp.route('', methods=['GET'])
@jwt_required()
def get_users():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    users = User.query.all()
    return jsonify([{
        "id": u.id,
        "username": u.username,
        "email": u.email,
        "role": u.role,
        "is_active": u.is_active,
        "created_at": u.created_at.isoformat()
    } for u in users]), 200

@admin_users_bp.route('/<int:user_id>/toggle', methods=['PUT'])
@jwt_required()
def toggle_user(user_id):
    user_id_current = get_jwt_identity()
    user = User.query.get(user_id_current)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    target_user = User.query.get(user_id)
    if not target_user:
        return jsonify({"error": "User not found"}), 404

    target_user.is_active = not target_user.is_active
    db.session.commit()
    return jsonify({"message": "User status updated"}), 200