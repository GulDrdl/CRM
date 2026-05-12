from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from app.models import User
from app.services.admin_analytics_service import (
    get_filter_options,
    get_discount_impact,
    get_ltv_vs_membership,
    get_cart_returns_analysis,
    get_session_purchase_gap,
    get_support_vs_churn,
)


admin_analytics_bp = Blueprint('admin_analytics', __name__)


def _admin_or_403():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user or user.role != 'admin':
        return None, (jsonify({'error': 'Unauthorized'}), 403)
    return user, None


def _filters():
    return {
        'country': (request.args.get('country') or '').strip() or None,
        'gender': (request.args.get('gender') or '').strip() or None,
        'signup_quarter': (request.args.get('signup_quarter') or '').strip() or None,
    }


@admin_analytics_bp.route('/filters', methods=['GET'])
@jwt_required()
def analytics_filters():
    _user, err = _admin_or_403()
    if err:
        return err
    return jsonify(get_filter_options()), 200


@admin_analytics_bp.route('/discount-impact', methods=['GET'])
@jwt_required()
def analytics_discount_impact():
    _user, err = _admin_or_403()
    if err:
        return err
    return jsonify(get_discount_impact(**_filters())), 200


@admin_analytics_bp.route('/cart-returns', methods=['GET'])
@jwt_required()
def analytics_cart_returns():
    _user, err = _admin_or_403()
    if err:
        return err
    return jsonify(get_cart_returns_analysis(**_filters())), 200


@admin_analytics_bp.route('/ltv-membership', methods=['GET'])
@jwt_required()
def analytics_ltv_membership():
    _user, err = _admin_or_403()
    if err:
        return err
    return jsonify(get_ltv_vs_membership(**_filters())), 200


@admin_analytics_bp.route('/session-purchase-gap', methods=['GET'])
@jwt_required()
def analytics_session_purchase_gap():
    _user, err = _admin_or_403()
    if err:
        return err
    return jsonify(get_session_purchase_gap(**_filters())), 200


@admin_analytics_bp.route('/support-vs-churn', methods=['GET'])
@jwt_required()
def analytics_support_vs_churn():
    _user, err = _admin_or_403()
    if err:
        return err
    return jsonify(get_support_vs_churn(**_filters())), 200
