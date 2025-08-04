from flask import Blueprint, request, jsonify
from services.auth_service import AuthService
from services.activity_service import log_user_login, log_user_logout
from flask_jwt_extended import jwt_required
from models.user import User

auth_bp = Blueprint('auth', __name__)
auth_service = AuthService()
user_model = User()

@auth_bp.route('/login', methods=['POST'])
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
        
        # Authenticate user
        result = auth_service.authenticate(data['email'], data['password'])

        # Log successful login activity
        user_ip = request.environ.get('HTTP_X_FORWARDED_FOR', request.environ.get('REMOTE_ADDR'))
        log_user_login(data['email'], user_ip)

        return jsonify({
            "success": True,
            "token": result['token'],
            "user": result['user']
        }), 200
        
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

        # Validate email format
        import re
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, data['email']):
            return jsonify({
                "success": False,
                "message": "Invalid email format"
            }), 400

        # Validate password strength
        password = data['password']
        if len(password) < 8:
            return jsonify({
                "success": False,
                "message": "Password must be at least 8 characters long"
            }), 400

        # Check password complexity
        if not (any(c.isupper() for c in password) and
                any(c.islower() for c in password) and
                any(c.isdigit() for c in password) and
                any(c in '!@#$%^&*()_+-=[]{}|;:,.<>?' for c in password)):
            return jsonify({
                "success": False,
                "message": "Password must contain uppercase, lowercase, numbers, and special characters"
            }), 400

        # Prepare user data
        user_data = {
            "name": data['name'].strip(),
            "email": data['email'].lower().strip(),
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
    # In a real implementation, you might want to blacklist the token
    # For now, we'll just return success
    return jsonify({"success": True}), 200

@auth_bp.route('/refresh', methods=['POST'])
@jwt_required()
def refresh_token():
    """POST /api/v1/auth/refresh"""
    try:
        current_user = auth_service.get_current_user()
        if not current_user:
            return jsonify({"message": "User not found"}), 404
        
        # Create new access token
        from flask_jwt_extended import create_access_token
        new_token = create_access_token(identity=current_user["id"])
        
        return jsonify({
            "success": True,
            "token": new_token
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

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
