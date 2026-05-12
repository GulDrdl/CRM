from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from flask_migrate import Migrate
from config import Config

db = SQLAlchemy()
jwt = JWTManager()
migrate = Migrate()

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    jwt.init_app(app)
    CORS(app)
    migrate.init_app(app, db)

    @jwt.token_in_blocklist_loader
    def is_token_revoked(_jwt_header, jwt_payload):
        user_id = jwt_payload.get('sub')
        token_email = (jwt_payload.get('email') or '').strip().lower()

        if not user_id:
            return True

        from app.models import User

        try:
            user = User.query.get(int(user_id))
        except (TypeError, ValueError):
            return True

        if not user or not user.is_active:
            return True

        current_email = (user.email or '').strip().lower()
        # Tokens without email claim are treated as stale.
        if not token_email:
            return True

        return token_email != current_email

    with app.app_context():
        from app.services.bootstrap_service import ensure_default_admin
        ensure_default_admin(app)

        from app.services.job_scheduler_service import start_scheduler
        start_scheduler(app)

    # Register blueprints
    from app.routes.auth import auth_bp
    app.register_blueprint(auth_bp, url_prefix='/api/auth')

    from app.routes.contact import contact_bp
    app.register_blueprint(contact_bp, url_prefix='/api/contact')

    from app.routes.customer import customer_bp
    app.register_blueprint(customer_bp, url_prefix='/api/customer')

    from app.routes.admin.customers import admin_customers_bp
    app.register_blueprint(admin_customers_bp, url_prefix='/api/admin/customers')

    from app.routes.admin.users import admin_users_bp
    app.register_blueprint(admin_users_bp, url_prefix='/api/admin/users')

    from app.routes.admin.kpi import admin_kpi_bp
    app.register_blueprint(admin_kpi_bp, url_prefix='/api/admin/kpi')

    from app.routes.admin.email import admin_email_bp
    app.register_blueprint(admin_email_bp, url_prefix='/api/email')

    from app.routes.admin.segments import admin_segments_bp
    app.register_blueprint(admin_segments_bp, url_prefix='/api/admin/segments')

    from app.routes.admin.analytics import admin_analytics_bp
    app.register_blueprint(admin_analytics_bp, url_prefix='/api/admin/analytics')

    return app
