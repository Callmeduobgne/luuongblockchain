"""
Configuration settings for the Ibn Blockchain Network application
"""
import os
from datetime import timedelta

class Config:
    """Base configuration class"""
    # Security
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key-ibn-blockchain'
    
    # JWT Configuration
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'jwt-secret-key-ibn-blockchain'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=int(os.environ.get('JWT_ACCESS_TOKEN_EXPIRES', 1)))
    JWT_REFRESH_TOKEN_EXPIRES = timedelta(days=int(os.environ.get('JWT_REFRESH_TOKEN_EXPIRES', 30)))
    
    # Database Configuration
    MONGODB_URI = os.environ.get('MONGODB_URI') or 'mongodb://localhost:27017/ibn_blockchain'
    
    # Rate Limiting
    RATELIMIT_STORAGE_URL = os.environ.get('REDIS_URL') or 'memory://'
    
    # CORS Configuration
    CORS_ORIGINS = os.environ.get('CORS_ORIGINS', 'http://localhost:3000,http://localhost:3001').split(',')
    
    # API Configuration
    API_TITLE = 'Ibn Blockchain Network API'
    API_VERSION = 'v1'
    
    # Fabric Network Configuration
    FABRIC_NETWORK_PATH = os.environ.get('FABRIC_NETWORK_PATH') or '../fabric-ibn-network'
    FABRIC_CA_PATH = os.environ.get('FABRIC_CA_PATH') or '../ca-configs'
    
    # Logging
    LOG_LEVEL = os.environ.get('LOG_LEVEL', 'INFO')
    
    # Development settings
    DEBUG = False
    TESTING = False

class DevelopmentConfig(Config):
    """Development configuration"""
    DEBUG = True
    LOG_LEVEL = 'DEBUG'
    
class TestingConfig(Config):
    """Testing configuration"""
    TESTING = True
    MONGODB_URI = os.environ.get('TEST_MONGODB_URI') or 'mongodb://localhost:27017/ibn_blockchain_test'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(minutes=15)  # Shorter for testing
    
class ProductionConfig(Config):
    """Production configuration"""
    DEBUG = False
    # Production MongoDB should use authentication
    MONGODB_URI = os.environ.get('MONGODB_URI') or 'mongodb://ibn_user:ibn_password@localhost:27017/ibn_blockchain'
    
    # Production should use stronger secrets
    SECRET_KEY = os.environ.get('SECRET_KEY')
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY')
    
    # Only enforce strict secret requirements if explicitly set to production
    if os.environ.get('FLASK_ENV') == 'production':
        if not SECRET_KEY:
            raise ValueError("No SECRET_KEY set for production")
        if not JWT_SECRET_KEY:
            raise ValueError("No JWT_SECRET_KEY set for production")
    
    # Fallback to development secrets if not in strict production
    if not SECRET_KEY:
        SECRET_KEY = 'fallback-production-secret-key-ibn-blockchain'
    if not JWT_SECRET_KEY:
        JWT_SECRET_KEY = 'fallback-production-jwt-secret-ibn-blockchain'

# Configuration dictionary
config = {
    'development': DevelopmentConfig,
    'testing': TestingConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}
