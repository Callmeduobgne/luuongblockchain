import os
import secrets
from dotenv import load_dotenv
from datetime import timedelta
from pathlib import Path

# Load default .env then override with .env.local (if present) BEFORE reading envs
load_dotenv()
if Path('.env.local').exists():
    load_dotenv('.env.local', override=True)

class Config:
    # Security Configuration - Safe defaults with validation
    SECRET_KEY = os.getenv('SECRET_KEY') or secrets.token_hex(32)
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY') or secrets.token_hex(32)
    # flask-jwt-extended chấp nhận timedelta; dùng timedelta để tránh cách giải thích khác nhau giữa phiên bản
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(seconds=int(os.getenv('JWT_ACCESS_TOKEN_EXPIRES', 3600)))
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(seconds=int(os.getenv('JWT_REFRESH_TOKEN_EXPIRES', 7*24*3600)))  # 7 days
    
    # Cookie Configuration
    SECURE_COOKIES = os.getenv('SECURE_COOKIES', 'false').lower() == 'true'
    COOKIE_DOMAIN = os.getenv('COOKIE_DOMAIN', None)

    # Database Configuration with fallback
    MONGODB_URI = os.getenv('MONGODB_URI') or 'mongodb+srv://callmeduongne:Callmenam1@luong.efq8mjx.mongodb.net/ibn'

    # Fabric Configuration
    FABRIC_NETWORK_PATH = os.getenv('FABRIC_NETWORK_PATH', '../fabric-ibn-network')

    # Password Policy
    PASSWORD_MIN_LENGTH = int(os.getenv('PASSWORD_MIN_LENGTH', 12))
    REQUIRE_STRONG_PASSWORDS = os.getenv('REQUIRE_STRONG_PASSWORDS', 'true').lower() == 'true'
    MAX_FAILED_LOGIN_ATTEMPTS = int(os.getenv('MAX_FAILED_LOGIN_ATTEMPTS', 5))
    ACCOUNT_LOCKOUT_DURATION = int(os.getenv('ACCOUNT_LOCKOUT_DURATION', 1800))  # 30 minutes

    # Security Headers
    SECURITY_HEADERS = {
        'X-Content-Type-Options': 'nosniff',
        'X-Frame-Options': 'DENY',
        'X-XSS-Protection': '1; mode=block',
        'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Content-Security-Policy': "default-src 'self'"
    }

    @staticmethod
    def validate_config():
        """Validate critical configuration on startup"""
        required_vars = ['SECRET_KEY', 'JWT_SECRET_KEY', 'MONGODB_URI']
        missing_vars = [var for var in required_vars if not os.getenv(var)]

        if missing_vars:
            raise ValueError(f"Missing required environment variables: {', '.join(missing_vars)}")

        # Check secret strength
        secret_key = os.getenv('SECRET_KEY', '')
        if len(secret_key) < 32:
            raise ValueError("SECRET_KEY must be at least 32 characters long")

        jwt_secret = os.getenv('JWT_SECRET_KEY', '')
        if len(jwt_secret) < 32:
            raise ValueError("JWT_SECRET_KEY must be at least 32 characters long")

        # Validate MongoDB URI format
        mongodb_uri = os.getenv('MONGODB_URI', '')
        if not (mongodb_uri.startswith('mongodb://') or mongodb_uri.startswith('mongodb+srv://')):
            raise ValueError("MONGODB_URI must be a valid MongoDB connection string")

        return True

class DevelopmentConfig(Config):
    DEBUG = True
    # Development can have weaker password requirements for testing
    PASSWORD_MIN_LENGTH = int(os.getenv('PASSWORD_MIN_LENGTH', 8))
    REQUIRE_STRONG_PASSWORDS = False

    # Use local MongoDB for development
    MONGODB_URI = os.getenv('MONGODB_URI', 'mongodb://ibn_admin:ibn_password@localhost:27018/ibn?authSource=admin')
    USE_REAL_DATABASE = 'true'

    @staticmethod
    def validate_config():
        """Relaxed validation for development"""
        # Only check if MongoDB URI is provided
        mongodb_uri = os.getenv('MONGODB_URI', 'mongodb://ibn_admin:ibn_password@localhost:27018/ibn?authSource=admin')
        if not mongodb_uri:
            raise ValueError("MONGODB_URI is required")
        return True

class ProductionConfig(Config):
    DEBUG = False

    # Additional production security
    SESSION_COOKIE_SECURE = True
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'

    # Stricter password requirements in production
    PASSWORD_MIN_LENGTH = int(os.getenv('PASSWORD_MIN_LENGTH', 12))
    REQUIRE_STRONG_PASSWORDS = True

    # Rate limiting in production
    RATELIMIT_STORAGE_URL = 'memory://'
    RATELIMIT_DEFAULT = "100 per hour"

class TestingConfig(Config):
    TESTING = True
    DEBUG = True
    # Use in-memory database for testing
    MONGODB_URI = 'mongodb://ibn_admin:ibn_password@localhost:27018/ibn?authSource=admin'
    PASSWORD_MIN_LENGTH = 6  # Relaxed for testing
    REQUIRE_STRONG_PASSWORDS = False

config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': DevelopmentConfig
}
