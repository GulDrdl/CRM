from flask_jwt_extended import create_access_token, get_jwt_identity

def generate_token(user_id, role, email=None):
    claims = {"role": role}
    if email:
        claims["email"] = str(email).strip().lower()
    return create_access_token(identity=user_id, additional_claims=claims)

def get_current_user_id():
    return get_jwt_identity()