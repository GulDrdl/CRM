from app.models import User
from app.utils.jwt_utils import generate_token

def authenticate_user(identifier, password, expected_role=None):
    identifier = (identifier or '').strip()
    user = User.query.filter(
        (User.username == identifier) | (User.email == identifier.lower())
    ).first()

    if user and user.check_password(password) and user.is_active:
        if expected_role and user.role != expected_role:
            return None, None
        return generate_token(str(user.id), user.role, user.email), user
    return None, None