from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import User
from app.services.segmentation_service import (
    get_segment_analytics,
    get_demographic_segments,
    calculate_segments
)

admin_segments_bp = Blueprint('admin_segments', __name__)


@admin_segments_bp.route('/analytics', methods=['GET'])
@jwt_required()
def get_analytics():
    """Get analytics for all segments"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403
    
    analytics = get_segment_analytics()
    return jsonify({
        "timestamp": __import__('datetime').datetime.utcnow().isoformat(),
        "total_segments": len(analytics),
        "segments": analytics
    }), 200


@admin_segments_bp.route('/demographic', methods=['GET'])
@jwt_required()
def get_demographic():
    """Get demographic breakdowns"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403
    
    demographics = get_demographic_segments()
    return jsonify(demographics), 200


@admin_segments_bp.route('/recalculate', methods=['POST'])
@jwt_required()
def recalculate():
    """Recalculate all segments"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403
    
    result = calculate_segments()
    return jsonify({
        "status": "success",
        "message": f"Segmented {result['segmented']} customers",
        "result": result
    }), 200
