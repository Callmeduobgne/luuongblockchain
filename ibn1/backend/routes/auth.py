from flask import Blueprint, request, jsonify, current_app
from services.auth_service import AuthService
from services.activity_service import log_user_login, log_user_logout
from flask_jwt_extended import (
    jwt_required,
    create_access_token,
    create_refresh_token,
    get_jwt_identity,
    get_jwt
)
from utils.limiter import limiter as limiter_instance
from models.user import User
from utils.password_validator import PasswordValidator

auth_bp = Blueprint('auth', __name__)
auth_service = AuthService()
user_model = User()

@auth_bp.route('/login', methods=['POST'])
@limiter_instance.limit("10/minute")
def login():
    """POST /api/v1/auth/login"""
    try:
        data = request.get_json()

        # Validate input
        if not data or not data.get('email') or not data.get('password'):
            return jsonify({
                "success": False,
                "message": "Email and password are required"
            }), 400
        
        # Sanitize input
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        
        # Basic input validation
        if len(email) > 254 or len(password) > 128:
            return jsonify({
                "success": False,
                "message": "Invalid input length"
            }), 400
        
        # Check for potential injection attempts
        dangerous_patterns = ['<script', 'javascript:', 'data:', 'vbscript:', 'onload=', 'onerror=']
        if any(pattern in email.lower() for pattern in dangerous_patterns):
            return jsonify({
                "success": False,
                "message": "Invalid input format"
            }), 400

        # Authenticate user
        result = auth_service.authenticate(email, password)

        # Log successful login activity (only after successful authentication)
        user_ip = request.environ.get('HTTP_X_FORWARDED_FOR', request.environ.get('REMOTE_ADDR'))
        log_user_login(email, user_ip)

        # Create response
        response = jsonify({
            "success": True,
            "user": result['user']
        })
        
        # Set HttpOnly cookies
        access_token_expires = current_app.config.get('JWT_ACCESS_TOKEN_EXPIRES')
        if hasattr(access_token_expires, 'total_seconds'):
            access_token_expires = int(access_token_expires.total_seconds())
        else:
            access_token_expires = access_token_expires or 3600
            
        response.set_cookie(
            'access_token',
            result['token'],
            httponly=True,
            secure=current_app.config.get('SECURE_COOKIES', False),
            samesite='Lax',
            max_age=access_token_expires,
            path='/'
        )
        
        # Issue refresh token and set as HttpOnly cookie
        refresh_token = create_refresh_token(identity=result['user']['id'])
        refresh_token_expires = current_app.config.get('JWT_REFRESH_TOKEN_EXPIRES')
        if hasattr(refresh_token_expires, 'total_seconds'):
            refresh_token_expires = int(refresh_token_expires.total_seconds())
        else:
            refresh_token_expires = refresh_token_expires or 7*24*3600
            
        response.set_cookie(
            'refresh_token',
            refresh_token,
            httponly=True,
            secure=current_app.config.get('SECURE_COOKIES', False),
            samesite='Lax',
            max_age=refresh_token_expires,
            path='/'
        )
        
        return response, 200

    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 401

@auth_bp.route('/register', methods=['POST'])
def register():
    """POST /api/v1/auth/register"""
    try:
        data = request.get_json()

        # Validate required fields
        required_fields = ['name', 'email', 'password']
        if not data or not all(field in data for field in required_fields):
            return jsonify({
                "success": False,
                "message": "Name, email, and password are required"
            }), 400

        # Sanitize input
        name = data.get('name', '').strip()
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        
        # Basic input validation
        if len(name) > 100 or len(email) > 254 or len(password) > 128:
            return jsonify({
                "success": False,
                "message": "Invalid input length"
            }), 400
        
        # Check for potential injection attempts
        dangerous_patterns = ['<script', 'javascript:', 'data:', 'vbscript:', 'onload=', 'onerror=']
        if any(pattern in (name + email).lower() for pattern in dangerous_patterns):
            return jsonify({
                "success": False,
                "message": "Invalid input format"
            }), 400

        # Validate email format
        import re
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, email):
            return jsonify({
                "success": False,
                "message": "Invalid email format"
            }), 400

        # Validate password using centralized PasswordValidator
        strict = bool(current_app.config.get('REQUIRE_STRONG_PASSWORDS', False))
        min_len = int(current_app.config.get('PASSWORD_MIN_LENGTH', 8))
        validator = PasswordValidator(min_length=min_len)
        if strict:
            is_valid, errors = validator.validate_password(password)
            if not is_valid:
                return jsonify({
                    "success": False,
                    "message": "Password validation failed",
                    "errors": errors,
                    "min_length": min_len
                }), 400
        else:
            # Dev mode: enforce only minimum length using the same source of truth
            if len(password) < min_len:
                return jsonify({
                    "success": False,
                    "message": f"Password must be at least {min_len} characters long",
                    "min_length": min_len
                }), 400

        # Prepare user data
        user_data = {
            "name": name,
            "email": email,
            "password": password,
            "role": "developer",  # Default role for registration
            "msp_id": data.get('organization', 'IbnMSP')
        }

        # Create user
        result = user_model.create_user(user_data)

        if not result['success']:
            return jsonify({
                "success": False,
                "message": result['message']
            }), 400

        # Authenticate the newly created user
        auth_result = auth_service.authenticate(user_data['email'], user_data['password'])

        # Log registration activity
        user_ip = request.environ.get('HTTP_X_FORWARDED_FOR', request.environ.get('REMOTE_ADDR'))
        log_user_login(user_data['email'], user_ip, activity_type='registration')

        return jsonify({
            "success": True,
            "message": "Registration successful",
            "token": auth_result['token'],
            "user": auth_result['user']
        }), 201

    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"Registration failed: {str(e)}"
        }), 500

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """GET /api/v1/auth/me"""
    try:
        user = auth_service.get_current_user()
        if not user:
            return jsonify({"message": "User not found"}), 404
        
        return jsonify(user), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@auth_bp.route('/logout', methods=['POST'])
@jwt_required()
def logout():
    """POST /api/v1/auth/logout"""
    # Create response
    response = jsonify({"success": True})
    
    # Clear HttpOnly cookies
    response.set_cookie(
        'access_token',
        '',
        httponly=True,
        secure=current_app.config.get('SECURE_COOKIES', False),
        samesite='Lax',
        max_age=0,
        expires=0,
        path='/'
    )
    
    response.set_cookie(
        'refresh_token',
        '',
        httponly=True,
        secure=current_app.config.get('SECURE_COOKIES', False),
        samesite='Lax',
        max_age=0,
        expires=0,
        path='/'
    )
    
    return response, 200

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh_token():
    """POST /api/v1/auth/refresh (use refresh token)
    Rotates both access & refresh tokens (simple rotation without blacklist)."""
    try:
        user_id = get_jwt_identity()
        new_access_token = create_access_token(identity=user_id)
        new_refresh_token = create_refresh_token(identity=user_id)
        
        # Create response
        response = jsonify({"success": True})
        
        # Set new HttpOnly cookies
        access_token_expires = current_app.config.get('JWT_ACCESS_TOKEN_EXPIRES')
        if hasattr(access_token_expires, 'total_seconds'):
            access_token_expires = int(access_token_expires.total_seconds())
        else:
            access_token_expires = access_token_expires or 3600
            
        response.set_cookie(
            'access_token',
            new_access_token,
            httponly=True,
            secure=current_app.config.get('SECURE_COOKIES', False),
            samesite='Lax',
            max_age=access_token_expires,
            path='/'
        )
        
        refresh_token_expires = current_app.config.get('JWT_REFRESH_TOKEN_EXPIRES')
        if hasattr(refresh_token_expires, 'total_seconds'):
            refresh_token_expires = int(refresh_token_expires.total_seconds())
        else:
            refresh_token_expires = refresh_token_expires or 7*24*3600
            
        response.set_cookie(
            'refresh_token',
            new_refresh_token,
            httponly=True,
            secure=current_app.config.get('SECURE_COOKIES', False),
            samesite='Lax',
            max_age=refresh_token_expires,
            path='/'
        )
        
        return response, 200
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@auth_bp.route('/token-info', methods=['GET'])
@jwt_required()
def token_info():
    """GET /api/v1/auth/token-info
    Debug endpoint: returns limited metadata about current access token.
    NOT for production exposure without proper protection.
    """
    try:
        claims = get_jwt()
        return jsonify({
            "success": True,
            "identity": get_jwt_identity(),
            "type": claims.get('type'),
            "fresh": claims.get('fresh', False),
            "issued_at": claims.get('iat'),
            "expires": claims.get('exp')
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": str(e)}), 500

@auth_bp.route('/change-password', methods=['POST'])
@jwt_required()
def change_password():
    """POST /api/v1/auth/change-password"""
    try:
        data = request.get_json()
        
        # Validate input
        if not data or not data.get('current_password') or not data.get('new_password'):
            return jsonify({
                "success": False,
                "message": "Current password and new password are required"
            }), 400
        
        current_user = auth_service.get_current_user()
        if not current_user:
            return jsonify({"message": "User not found"}), 404
        
        # Verify current password
        from models.user import User
        user_model = User()
        if not user_model.verify_password(current_user, data['current_password']):
            return jsonify({
                "success": False,
                "message": "Current password is incorrect"
            }), 400
        
        # Update password
        user_model.update_user(current_user["id"], {"password": data['new_password']})
        
        return jsonify({
            "success": True,
            "message": "Password changed successfully"
        }), 200
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

# Duplicate route removed - using the first change_password route above
