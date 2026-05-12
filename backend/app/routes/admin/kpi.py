from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models import User
from app.services.kpi_service import get_kpi_snapshot
from app.services.customer_analytics_service import recompute_all_customer_metrics

admin_kpi_bp = Blueprint('admin_kpi', __name__)


@admin_kpi_bp.route('/snapshot', methods=['GET'])
@jwt_required()
def get_snapshot():
    """Get comprehensive KPI snapshot for admin dashboard"""
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403
    
    snapshot = get_kpi_snapshot()
    return jsonify(snapshot), 200


@admin_kpi_bp.route('/recompute-metrics', methods=['POST'])
@jwt_required()
def recompute_metrics():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return jsonify({"error": "Unauthorized"}), 403

    result = recompute_all_customer_metrics()
    return jsonify({
        "message": "Metrics recomputation completed",
        "result": result,
    }), 200
