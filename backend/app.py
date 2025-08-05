import os
from dotenv import load_dotenv
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from config import config
from config.database import Database

# Load environment variables
# Load .env first, then override with .env.local for development
load_dotenv('.env')  # Load production config first
if os.path.exists('.env.local'):
    load_dotenv('.env.local', override=True)  # Override with local config

def create_app(config_name='development'):
    app = Flask(__name__)

    # Load configuration
    app.config.from_object(config[config_name])

    # Initialize extensions
    CORS(app,
         origins=[
             'http://localhost:3000',
             'http://localhost:3001',
             'http://localhost:3002',
             'http://127.0.0.1:3001',
             'http://192.168.1.147:3001',  # Server frontend
             'http://192.168.1.147:3000',  # Server frontend alternative
             'http://192.168.1.147:3002'   # Server frontend alternative
         ],
         allow_headers=['Content-Type', 'Authorization', 'X-Requested-With'],
         methods=['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
         supports_credentials=True)
    jwt = JWTManager(app)

    # Quick start mode optimizations
    quick_start = os.getenv('QUICK_START', '0') == '1'
    if quick_start:
        print("⚡ Quick start mode enabled - skipping heavy initializations")
    
    # Initialize database
    with app.app_context():
        Database.initialize()

        # Create indexes for better performance (skip in quick start)
        if not quick_start and not os.getenv('SKIP_DB_INDEXES'):
            try:
                Database.create_indexes()
                print("Database indexes created successfully")
            except Exception as e:
                print(f"Error creating indexes: {e}")
        elif quick_start:
            print("⚡ Skipping database indexes creation for faster startup")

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
    
    # Health check endpoint
    @app.route('/health')
    def health_check():
        return jsonify({
            "status": "healthy",
            "service": "IBN Backend API",
            "version": "1.0.0"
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
    
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({"message": "Token has expired"}), 401
    
    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return jsonify({"message": "Invalid token"}), 401
    
    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return jsonify({"message": "Authorization token is required"}), 401
    
    return app

if __name__ == '__main__':
    app = create_app()
    port = int(os.getenv('PORT', 5003))  # Use port 5003 as default
    app.run(debug=True, host='0.0.0.0', port=port)
