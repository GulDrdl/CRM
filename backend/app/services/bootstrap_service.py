from app import db
from app.models import User
from sqlalchemy.exc import SQLAlchemyError


def ensure_default_admin(app):
    username = app.config.get('DEFAULT_ADMIN_USERNAME', 'admin')
    password = app.config.get('DEFAULT_ADMIN_PASSWORD', 'admin123')
    email = app.config.get('DEFAULT_ADMIN_EMAIL', 'admin@crm.local')

    try:
        admin_user = User.query.filter_by(username=username).first()
        if admin_user:
            dirty = False
            if not admin_user.is_active:
                admin_user.is_active = True
                dirty = True
            if admin_user.role != 'admin':
                admin_user.role = 'admin'
                dirty = True
            if not admin_user.email:
                admin_user.email = email
                dirty = True
            if dirty:
                db.session.commit()
            return

        admin_user = User(username=username)
        admin_user.set_password(password)
        admin_user.is_active = True
        admin_user.role = 'admin'
        admin_user.email = email
        db.session.add(admin_user)
        db.session.commit()
    except SQLAlchemyError:
        db.session.rollback()
        # Database may not be initialized yet; skip bootstrap for now.
        return
