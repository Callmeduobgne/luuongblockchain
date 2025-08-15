import os
from flask import Flask, jsonify
from flask import request
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from utils.limiter import limiter as limiter_instance
from config import config  # type: ignore  # (workspace module resolution)
from config.database import Database

def create_app(config_name='development'):
    app = Flask(__name__)

    # Load configuration
    app.config.from_object(config[config_name])

    # Initialize extensions
    # Configure CORS origins via env (comma-separated), fallback to common localhost ports
    cors_origins_env = os.getenv('CORS_ORIGINS', '')
    if cors_origins_env:
        origins = [o.strip() for o in cors_origins_env.split(',') if o.strip()]
    else:
        origins = [
            'http://localhost:3000',
            'http://localhost:3001',
            'http://localhost:3002',
            'http://127.0.0.1:3000',
            'http://127.0.0.1:3001',
            'http://127.0.0.1:3002'
        ]
        extra_origins = os.getenv('EXTRA_CORS_ORIGINS', '')
        if extra_origins:
            origins.extend([o.strip() for o in extra_origins.split(',') if o.strip()])
    CORS(app,
         origins=origins,
         allow_headers=['Content-Type', 'Authorization', 'X-Requested-With'],
         methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
         supports_credentials=True)
    jwt = JWTManager(app)
    # Rate Limiter (basic, per IP)
    limiter_instance.init_app(app)

    # Quick start mode optimizations
    quick_start = os.getenv('QUICK_START', '0') == '1'
    if quick_start:
        print("⚡ Quick start mode enabled - skipping heavy initializations")
    
    # Initialize database
    with app.app_context():
        Database.initialize()

        if quick_start:
            print("⚡ Quick start: index creation handled in Database.initialize or skipped by config")

    # Import blueprints after database initialization
    from routes.auth import auth_bp
    from routes.users import users_bp
    from routes.projects import projects_bp
    from routes.channels import channels_bp
    from routes.chaincodes import chaincodes_bp
    from routes.fabric import fabric_bp
    from routes.analytics import analytics_bp
    from routes.dashboard import dashboard_bp

    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/v1/auth')
    app.register_blueprint(users_bp, url_prefix='/api/v1/users')
    app.register_blueprint(projects_bp, url_prefix='/api/v1/projects')
    app.register_blueprint(channels_bp, url_prefix='/api/v1/channels')
    app.register_blueprint(chaincodes_bp, url_prefix='/api/v1/chaincodes')
    app.register_blueprint(fabric_bp, url_prefix='/api/v1/fabric')
    app.register_blueprint(analytics_bp, url_prefix='/api/v1/analytics')
    app.register_blueprint(dashboard_bp, url_prefix='/api/v1/dashboard')
    
    # Unified error formatting helper
    def format_error(code: str, message: str, status: int = 400, details=None):
        return jsonify({
            "code": code,
            "message": message,
            "details": details,
            "timestamp": __import__('datetime').datetime.utcnow().isoformat() + 'Z'
        }), status

    @app.errorhandler(400)
    def handle_400(e):
        return format_error('BAD_REQUEST', str(getattr(e, 'description', e)))

    @app.errorhandler(401)
    def handle_401(e):
        return format_error('UNAUTHORIZED', 'Authentication required', 401)

    @app.errorhandler(403)
    def handle_403(e):
        return format_error('FORBIDDEN', 'Access denied', 403)

    @app.errorhandler(404)
    def handle_404(e):
        return format_error('NOT_FOUND', 'Resource not found', 404)

    @app.errorhandler(500)
    def handle_500(e):
        return format_error('INTERNAL_ERROR', 'Internal server error', 500, details=str(e))

    @app.route('/api/v1/health')
    def health_check():
        return jsonify({
            "status": "ok",
            "message": "IBN Backend API is running",
            "endpoints": {
                "auth": "/api/v1/auth",
                "users": "/api/v1/users",
                "projects": "/api/v1/projects",
                "channels": "/api/v1/channels",
                "chaincodes": "/api/v1/chaincodes",
                "deployments": "/api/v1/chaincodes/deployments/active"
            }
        }), 200

    # Active deployments stub endpoint
    @app.route('/api/v1/chaincodes/deployments/active', methods=['GET'])
    def get_active_deployments():
        # In future: query a deployment tracking collection or in-memory state
        # For now: return empty list with schema placeholder
        return jsonify({
            "deployments": [],
            "poll_interval_ms": 5000
        }), 200
    
    # Root endpoint
    @app.route('/')
    def root():
        return jsonify({
            "message": "IBN Blockchain Network Backend API",
            "version": "1.0.0",
            "endpoints": {
                "health": "/health",
                "auth": "/api/v1/auth",
                "users": "/api/v1/users",
                "projects": "/api/v1/projects",
                "channels": "/api/v1/channels",
                "chaincodes": "/api/v1/chaincodes",
                "fabric": "/api/v1/fabric",
                "analytics": "/api/v1/analytics"
            }
        }), 200
    
    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({"message": "Endpoint not found"}), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        return jsonify({"message": "Internal server error"}), 500

    # Apply security headers from config
    @app.after_request
    def apply_security_headers(response):
        headers = app.config.get('SECURITY_HEADERS', {})
        for k, v in headers.items():
            response.headers[k] = v
        return response
    
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        app.logger.warning(f"JWT expired for identity={jwt_payload.get('sub')} exp={jwt_payload.get('exp')}")
        return jsonify({"message": "Token has expired", "error": "expired"}), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        app.logger.warning(f"Invalid JWT: {error}")
        return jsonify({"message": "Invalid token", "error": "invalid"}), 401

    @jwt.unauthorized_loader
    def missing_token_callback(error):
        app.logger.info(f"Missing auth header: {error}")
        return jsonify({"message": "Authorization token is required", "error": "missing"}), 401
    
    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.getenv('PORT', 5001))  # Default to 5001
    app.run(debug=True, host='0.0.0.0', port=port)
