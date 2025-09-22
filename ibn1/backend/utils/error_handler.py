"""
Centralized error handling utilities
"""

import logging
from flask import jsonify, request
from exceptions import (
    IBNException, AuthenticationError, InvalidCredentialsError,
    AccountLockedError, InactiveAccountError, FabricNetworkError,
    NetworkStatusError, ChaincodeDeploymentError, ValidationError, DatabaseError
)

logger = logging.getLogger(__name__)

def handle_ibn_exception(error: IBNException):
    """Handle custom IBN exceptions"""
    error_response = {
        "code": error.error_code,
        "message": error.message,
        "details": error.details,
        "timestamp": error.timestamp.isoformat() + 'Z',
        "path": request.path if request else None,
        "method": request.method if request else None
    }
    
    # Log error with appropriate level
    if isinstance(error, AuthenticationError):
        logger.warning(f"Authentication error: {error.message}", extra={
            "error_code": error.error_code,
            "path": request.path if request else None,
            "ip": request.remote_addr if request else None
        })
    elif isinstance(error, FabricNetworkError):
        logger.error(f"Fabric network error: {error.message}", extra={
            "error_code": error.error_code,
            "details": error.details
        })
    else:
        logger.error(f"IBN error: {error.message}", extra={
            "error_code": error.error_code,
            "details": error.details
        })
    
    return error_response

def get_http_status_code(error: IBNException) -> int:
    """Get appropriate HTTP status code for IBN exception"""
    if isinstance(error, InvalidCredentialsError):
        return 401
    elif isinstance(error, AccountLockedError):
        return 423  # Locked
    elif isinstance(error, InactiveAccountError):
        return 403
    elif isinstance(error, ValidationError):
        return 400
    elif isinstance(error, FabricNetworkError):
        return 503  # Service Unavailable
    elif isinstance(error, DatabaseError):
        return 500
    else:
        return 500

def format_error_response(error: IBNException) -> tuple:
    """Format error response with appropriate HTTP status"""
    error_data = handle_ibn_exception(error)
    status_code = get_http_status_code(error)
    return jsonify(error_data), status_code

def log_security_event(event_type: str, message: str, user_id: str = None, ip_address: str = None):
    """Log security-related events"""
    logger.warning(f"SECURITY_EVENT: {event_type} - {message}", extra={
        "event_type": event_type,
        "user_id": user_id,
        "ip_address": ip_address,
        "timestamp": __import__('datetime').datetime.utcnow().isoformat()
    })

def log_network_event(event_type: str, message: str, details: dict = None):
    """Log network-related events"""
    logger.info(f"NETWORK_EVENT: {event_type} - {message}", extra={
        "event_type": event_type,
        "details": details or {},
        "timestamp": __import__('datetime').datetime.utcnow().isoformat()
    })
