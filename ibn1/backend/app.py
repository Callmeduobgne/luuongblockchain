import os
from flask import Flask, jsonify
from flask import request
from flask_cors import CORS
from flask_jwt_extended import JWTManager, jwt_required
from utils.limiter import limiter as limiter_instance
import redis
from config import config  # type: ignore  # (workspace module resolution)
from config.database import Database
from exceptions import IBNException
from utils.error_handler import format_error_response

def create_app(config_name='development'):
    app = Flask(__name__)

    # Load configuration
    app.config.from_object(config[config_name])

    # Initialize Redis for rate limiting (production)
    redis_url = os.getenv('REDIS_URL')
    if redis_url:
        try:
            redis_client = redis.from_url(redis_url)
            redis_client.ping()
            print(f"✅ Redis connected: {redis_url}")
            # Update limiter to use Redis
            limiter_instance.init_app(app)
        except Exception as e:
            print(f"⚠️ Redis connection failed, using memory storage: {e}")
            limiter_instance.init_app(app)
    else:
        print("📝 Using in-memory rate limiting (dev mode)")
        limiter_instance.init_app(app)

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
            'http://127.0.0.1:3002',
            'http://localhost:3333',
            'http://127.0.0.1:3333'
        ]
        
        # Add production domains if in production mode
        if config_name == 'production':
            production_origins = [
                'https://ibn.ictu.edu.vn',
                'https://www.ibn.ictu.edu.vn',
                'https://blockchain.ictu.edu.vn'
            ]
            origins.extend(production_origins)
        
        extra_origins = os.getenv('EXTRA_CORS_ORIGINS', '')
        if extra_origins:
            origins.extend([o.strip() for o in extra_origins.split(',') if o.strip()])
    # Log CORS configuration for debugging
    print(f"🌐 CORS Origins configured: {origins}")
    
    # Configure JWT to use cookies BEFORE initializing JWTManager
    app.config['JWT_TOKEN_LOCATION'] = ['cookies']
    app.config['JWT_COOKIE_SECURE'] = app.config.get('SECURE_COOKIES', False)
    app.config['JWT_COOKIE_CSRF_PROTECT'] = False  # Disable CSRF for API
    app.config['JWT_COOKIE_SAMESITE'] = 'Lax'
    app.config['JWT_ACCESS_COOKIE_NAME'] = 'access_token'
    app.config['JWT_REFRESH_COOKIE_NAME'] = 'refresh_token'
    app.config['JWT_COOKIE_DOMAIN'] = app.config.get('COOKIE_DOMAIN', None)
    
    # Initialize JWT Manager AFTER configuring cookies
    jwt = JWTManager(app)
    
    CORS(app,
         origins=origins,
         allow_headers=[
             'Content-Type', 
             'X-Requested-With',
             'Accept',
             'Origin',
             'Access-Control-Request-Method',
             'Access-Control-Request-Headers'
         ],
         methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
         supports_credentials=True,
         expose_headers=['Content-Range', 'X-Content-Range'],
         max_age=86400,  # Cache preflight for 24 hours
         automatic_options=True)  # Let Flask-CORS handle OPTIONS automatically
    
    # Rate Limiter already initialized above

    # CORS preflight handler for HttpOnly cookies
    @app.before_request
    def handle_options_preflight():
        if request.method == 'OPTIONS':
            # Build default empty OPTIONS response
            resp = app.make_default_options_response()
            origin = request.headers.get('Origin')
            if origin in origins:
                resp.headers['Access-Control-Allow-Origin'] = origin
                resp.headers['Access-Control-Allow-Credentials'] = 'true'
            # Allow necessary headers for HttpOnly cookies
            requested_headers = request.headers.get('Access-Control-Request-Headers', 'Content-Type')
            resp.headers['Access-Control-Allow-Headers'] = requested_headers
            # Echo requested method or allow common methods
            requested_method = request.headers.get('Access-Control-Request-Method', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
            resp.headers['Access-Control-Allow-Methods'] = requested_method
            resp.headers['Access-Control-Max-Age'] = '86400'
            return resp, 200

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
    from routes.fabric_simple import fabric_simple_bp
    from routes.analytics import analytics_bp
    from routes.dashboard import dashboard_bp

    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/v1/auth')
    app.register_blueprint(users_bp, url_prefix='/api/v1/users')
    app.register_blueprint(projects_bp, url_prefix='/api/v1/projects')
    app.register_blueprint(channels_bp, url_prefix='/api/v1/channels')
    app.register_blueprint(chaincodes_bp, url_prefix='/api/v1/chaincodes')
    # Add route mapping for frontend compatibility (before blueprint registration)
    @app.route('/api/v1/network/status', methods=['GET'])
    def network_status_alias():
        from services.fabric_sdk_service import FabricSDKService
        from datetime import datetime
        
        try:
            fabric_service = FabricSDKService()
            status = fabric_service.get_network_status()
            
            public_status = {
                **status,
                "last_updated": datetime.utcnow().isoformat()
            }
            
            return jsonify(public_status), 200
            
        except Exception as e:
            return jsonify({
                "error": "Failed to get network status",
                "message": str(e)
            }), 500

    app.register_blueprint(fabric_simple_bp, url_prefix='/api/v1/fabric')
    app.register_blueprint(analytics_bp, url_prefix='/api/v1/analytics')
    app.register_blueprint(dashboard_bp, url_prefix='/api/v1/dashboard')
    
    # Use centralized error formatting from utils

    @app.errorhandler(400)
    def handle_400(e):
        return jsonify({
            "code": "BAD_REQUEST",
            "message": str(getattr(e, 'description', e)),
            "timestamp": __import__('datetime').datetime.utcnow().isoformat() + 'Z'
        }), 400

    @app.errorhandler(401)
    def handle_401(e):
        return jsonify({
            "code": "UNAUTHORIZED",
            "message": "Authentication required",
            "timestamp": __import__('datetime').datetime.utcnow().isoformat() + 'Z'
        }), 401

    @app.errorhandler(403)
    def handle_403(e):
        return jsonify({
            "code": "FORBIDDEN",
            "message": "Access denied",
            "timestamp": __import__('datetime').datetime.utcnow().isoformat() + 'Z'
        }), 403

    @app.errorhandler(404)
    def handle_404(e):
        return jsonify({
            "code": "NOT_FOUND",
            "message": "Resource not found",
            "timestamp": __import__('datetime').datetime.utcnow().isoformat() + 'Z'
        }), 404

    @app.errorhandler(IBNException)
    def handle_ibn_exception(error):
        return format_error_response(error)

    @app.errorhandler(500)
    def handle_500(e):
        return jsonify({
            "code": "INTERNAL_ERROR",
            "message": "Internal server error",
            "details": str(e),
            "timestamp": __import__('datetime').datetime.utcnow().isoformat() + 'Z'
        }), 500

    # CORS Error Handler for HttpOnly cookies
    @app.after_request
    def after_request(response):
        # Add CORS headers to all responses (unconditionally for reliability)
        origin = request.headers.get('Origin')
        if origin in origins:
            response.headers['Access-Control-Allow-Origin'] = origin
            response.headers['Access-Control-Allow-Credentials'] = 'true'
        # Always include these so preflight sees them (no Authorization header needed)
        response.headers['Access-Control-Allow-Headers'] = 'Content-Type, X-Requested-With, Accept, Origin, Access-Control-Request-Method, Access-Control-Request-Headers'
        response.headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
        response.headers['Access-Control-Max-Age'] = '86400'
        
        # Log CORS issues for debugging
        if response.status_code >= 400 and origin:
            print(f"🚨 CORS Issue: {response.status_code} for origin {origin}")
        
        return response

    @app.route('/api/v1/health')
    def health_check():
        return jsonify({
            "status": "ok",
            "message": "IBN Backend API is running",
            "cors_origins": origins,
            "endpoints": {
                "auth": "/api/v1/auth",
                "users": "/api/v1/users",
                "projects": "/api/v1/projects",
                "channels": "/api/v1/channels",
                "chaincodes": "/api/v1/chaincodes",
                "deployments": "/api/v1/chaincodes/deployments/active"
            }
        }), 200

    @app.route('/api/v1/cors-test', methods=['GET', 'POST', 'OPTIONS'])
    def cors_test():
        """Test endpoint for CORS debugging with HttpOnly cookies"""
        return jsonify({
            "status": "ok",
            "message": "CORS test successful with HttpOnly cookies",
            "origin": request.headers.get('Origin'),
            "method": request.method,
            "cookies_sent": len(request.cookies),
            "cookie_names": list(request.cookies.keys()),
            "supports_credentials": True
        }), 200
    
    @app.route('/api/v1/jwt-debug', methods=['GET'])
    @jwt_required()
    def jwt_debug():
        """Debug endpoint for JWT cookies"""
        from flask_jwt_extended import get_jwt_identity, get_jwt
        try:
            # Try to get JWT identity
            user_id = get_jwt_identity()
            jwt_data = get_jwt()
            
            return jsonify({
                "status": "authenticated",
                "user_id": user_id,
                "jwt_data": jwt_data,
                "cookies": dict(request.cookies),
                "cookie_names": list(request.cookies.keys())
            }), 200
        except Exception as e:
            return jsonify({
                "status": "not_authenticated",
                "error": str(e),
                "cookies": dict(request.cookies),
                "cookie_names": list(request.cookies.keys())
            }), 401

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
    
    # Additional error handlers removed - using unified handlers above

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

# Create app instance for Gunicorn
app = create_app()

if __name__ == '__main__':
    port = int(os.getenv('PORT', 5001))  # Default to 5001
    app.run(debug=True, host='0.0.0.0', port=port)
