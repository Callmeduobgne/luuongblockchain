from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from models.user import User
from utils.password_validator import PasswordValidator
from exceptions import InvalidCredentialsError, AccountLockedError, InactiveAccountError
from utils.error_handler import log_security_event
from datetime import datetime, timedelta
from flask import request, current_app
import functools
import logging

logger = logging.getLogger(__name__)

class AuthService:
    def __init__(self):
        self.user_model = User()
        self.password_validator = PasswordValidator()
    
    def authenticate(self, email, password):
        """Authenticate user with security checks"""
        try:
            user = self.user_model.get_user_by_email_for_auth(email)

            if not user:
                # Log failed login attempt
                log_security_event("FAILED_LOGIN", f"Login attempt for non-existent user: {email}")
                raise InvalidCredentialsError("Invalid credentials")  # Don't reveal if user exists

            # Check if account is locked
            if self._is_account_locked(user):
                log_security_event("LOCKED_ACCOUNT_ACCESS", f"Login attempt on locked account: {email}")
                raise AccountLockedError("Account is temporarily locked due to multiple failed login attempts")

            if user["status"] != "Active":
                log_security_event("INACTIVE_ACCOUNT_ACCESS", f"Login attempt on inactive account: {email}")
                raise InactiveAccountError("Account is not active")

            # Verify password
            try:
                password_valid = self.user_model.verify_password(user, password)
                logger.info(f"Password verification for {email}: {password_valid}")
                if not password_valid:
                    # Increment failed login attempts
                    self._increment_failed_login_attempts(user["id"])
                    log_security_event("FAILED_LOGIN", f"Invalid password for user: {email}")
                    raise InvalidCredentialsError("Invalid credentials")
            except Exception as e:
                logger.error(f"Password verification error for {email}: {str(e)}")
                raise InvalidCredentialsError("Invalid credentials")

            # Reset failed login attempts on successful login
            self._reset_failed_login_attempts(user["id"])

            # Check if password change is required
            if user.get("password_change_required", False):
                self._log_security_event("PASSWORD_CHANGE_REQUIRED", f"User {email} needs to change password")
                return {
                    "password_change_required": True,
                    "message": "Password change required before accessing the system",
                    "user": {
                        "id": user["id"],
                        "name": user["name"],
                        "email": user["email"],
                        "role": user["role"],
                        "status": user["status"]
                    }
                }

            # Create access token
            access_token = create_access_token(identity=user["id"])

            # Update last login
            login_info = {
                "timestamp": datetime.utcnow(),
                "ip": self._get_client_ip(),
                "user_agent": self._get_user_agent()
            }
            self.user_model.update_last_login(user["id"], login_info)

            # Log successful login
            self._log_security_event("SUCCESSFUL_LOGIN", f"User {email} logged in successfully")

            return {
                "token": access_token,
                "user": {
                    "id": user["id"],
                    "name": user["name"],
                    "email": user["email"],
                    "role": user["role"],
                    "status": user["status"]
                }
            }

        except Exception as e:
            logger.error(f"Authentication failed for {email}: {str(e)}")
            raise
    
    def get_current_user(self):
        """Get current authenticated user"""
        user_id = get_jwt_identity()
        return self.user_model.get_user_by_id(user_id)
    
    def require_auth(self, f):
        """Decorator to require authentication"""
        @functools.wraps(f)
        @jwt_required()
        def decorated_function(*args, **kwargs):
            return f(*args, **kwargs)
        return decorated_function
    
    def require_role(self, required_roles):
        """Decorator to require specific roles"""
        def decorator(f):
            @functools.wraps(f)
            @jwt_required()
            def decorated_function(*args, **kwargs):
                current_user = self.get_current_user()
                if not current_user:
                    return {"message": "User not found"}, 404
                
                if current_user["role"] not in required_roles:
                    return {"message": "Insufficient permissions"}, 403
                
                return f(*args, **kwargs)
            return decorated_function
        return decorator
    
    def require_permission(self, permission):
        """Decorator to require specific permission"""
        def decorator(f):
            @functools.wraps(f)
            @jwt_required()
            def decorated_function(*args, **kwargs):
                current_user = self.get_current_user()
                if not current_user:
                    return {"message": "User not found"}, 404
                
                if not current_user["permissions"].get(permission, False):
                    return {"message": f"Permission '{permission}' required"}, 403
                
                return f(*args, **kwargs)
            return decorated_function
        return decorator

    def change_password(self, user_id, current_password, new_password):
        """Change user password with validation"""
        try:
            user = self.user_model.get_user_by_id(user_id)

            if not user:
                raise Exception("User not found")

            # Verify current password (unless it's a forced change)
            if current_password and not self.user_model.verify_password(user, current_password):
                self._log_security_event("FAILED_PASSWORD_CHANGE", f"Invalid current password for user: {user['email']}")
                raise Exception("Current password is incorrect")

            # Validate new password
            if current_app.config.get('REQUIRE_STRONG_PASSWORDS', True):
                is_valid, errors = self.password_validator.validate_password(new_password)
                if not is_valid:
                    raise Exception(f"Password validation failed: {'; '.join(errors)}")

            # Update password
            self.user_model.update_password(user_id, new_password)

            # Remove password change requirement
            self.user_model.update_user(user_id, {
                "password_change_required": False,
                "last_password_change": datetime.utcnow()
            })

            # Log password change
            self._log_security_event("PASSWORD_CHANGED", f"Password changed for user: {user['email']}")

            return {"success": True, "message": "Password changed successfully"}

        except Exception as e:
            logger.error(f"Password change failed for user {user_id}: {str(e)}")
            raise

    def _log_security_event(self, event_type, message):
        """Log security events"""
        try:
            from config.database import Database
            security_logs = Database.get_collection('security_logs')

            log_entry = {
                "event_type": event_type,
                "message": message,
                "timestamp": datetime.utcnow(),
                "ip_address": self._get_client_ip(),
                "user_agent": self._get_user_agent()
            }

            security_logs.insert_one(log_entry)
        except Exception as e:
            logger.error(f"Failed to log security event: {str(e)}")

    def _get_client_ip(self):
        """Get client IP address"""
        try:
            from flask import request
            return request.environ.get('HTTP_X_FORWARDED_FOR', request.environ.get('REMOTE_ADDR', 'unknown'))
        except:
            return 'unknown'

    def _get_user_agent(self):
        """Get user agent"""
        try:
            from flask import request
            return request.headers.get('User-Agent', 'unknown')
        except:
            return 'unknown'

    def _is_account_locked(self, user):
        """Check if account is locked"""
        failed_attempts = user.get('failed_login_attempts', 0)
        max_attempts = current_app.config.get('MAX_FAILED_LOGIN_ATTEMPTS', 5)
        return failed_attempts >= max_attempts

    def _increment_failed_login_attempts(self, user_id):
        """Increment failed login attempts"""
        try:
            from bson import ObjectId
            oid = ObjectId(user_id) if not isinstance(user_id, ObjectId) else user_id
            self.user_model.collection.update_one(
                {"_id": oid},
                {"$inc": {"failed_login_attempts": 1}}
            )
        except Exception as e:
            logger.error(f"Failed to increment login attempts: {str(e)}")

    def _reset_failed_login_attempts(self, user_id):
        """Reset failed login attempts"""
        try:
            from bson import ObjectId
            oid = ObjectId(user_id) if not isinstance(user_id, ObjectId) else user_id
            self.user_model.collection.update_one(
                {"_id": oid},
                {"$set": {"failed_login_attempts": 0}}
            )
        except Exception as e:
            logger.error(f"Failed to reset login attempts: {str(e)}")

# Create global instance
auth_service = AuthService()
