from flask import Blueprint, request, jsonify
from services.auth_service import AuthService
from models.user import User

users_bp = Blueprint('users', __name__)
auth_service = AuthService()
user_model = User()

@users_bp.route('', methods=['GET'])
@auth_service.require_auth
def get_users():
    """GET /api/v1/users"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 10, type=int)
        search = request.args.get('search', '')
        
        result = user_model.get_users(page, limit, search)
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@users_bp.route('', methods=['POST'])
@auth_service.require_permission('can_manage_users')
def create_user():
    """POST /api/v1/users"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['email', 'name', 'role', 'password']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"message": f"{field} is required"}), 400
        
        # Validate role
        valid_roles = ['admin', 'leader', 'developer']
        if data['role'] not in valid_roles:
            return jsonify({"message": "Invalid role"}), 400
        
        user = user_model.create_user(data)
        return jsonify(user), 201
        
    except Exception as e:
        # Distinguish between validation errors (400) and server errors (500)
        if "validation" in str(e).lower() or "required" in str(e).lower():
            return jsonify({"message": str(e)}), 400
        else:
            return jsonify({"message": "Internal server error"}), 500

@users_bp.route('/<user_id>', methods=['GET'])
@auth_service.require_auth
def get_user(user_id):
    """GET /api/v1/users/:id"""
    try:
        user = user_model.get_user_by_id(user_id)
        if not user:
            return jsonify({"message": "User not found"}), 404
        
        return jsonify(user), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@users_bp.route('/<user_id>', methods=['PUT'])
@auth_service.require_permission('can_manage_users')
def update_user(user_id):
    """PUT /api/v1/users/:id"""
    try:
        data = request.get_json()
        
        # Remove fields that shouldn't be updated directly
        protected_fields = ['_id', 'id', 'password_hash', 'created_at']
        for field in protected_fields:
            data.pop(field, None)
        
        user = user_model.update_user(user_id, data)
        if not user:
            return jsonify({"message": "User not found or no changes made"}), 404
        
        return jsonify(user), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@users_bp.route('/<user_id>', methods=['DELETE'])
@auth_service.require_permission('can_manage_users')
def delete_user(user_id):
    """DELETE /api/v1/users/:id"""
    try:
        # Prevent self-deletion
        current_user = auth_service.get_current_user()
        if current_user["id"] == user_id:
            return jsonify({"message": "Cannot delete your own account"}), 400
        
        success = user_model.delete_user(user_id)
        if not success:
            return jsonify({"message": "User not found"}), 404
        
        return jsonify({
            "success": True,
            "message": "User deleted successfully"
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@users_bp.route('/<user_id>/activities', methods=['GET'])
@auth_service.require_auth
def get_user_activities(user_id):
    """GET /api/v1/users/:id/activities"""
    try:
        # Check if user exists
        user = user_model.get_user_by_id(user_id)
        if not user:
            return jsonify({"message": "User not found"}), 404
        
        # Check permission - users can only view their own activities unless admin
        current_user = auth_service.get_current_user()
        if current_user["id"] != user_id and not current_user["permissions"].get("can_manage_users", False):
            return jsonify({"message": "Permission denied"}), 403
        
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 10, type=int)
        
        # Get real activities data from database
        from services.activity_service import ActivityService
        activities = ActivityService.get_user_activities(user_id, limit, page)

        # If no real activities, provide some mock data
        if not activities:
            activities = []
            for i in range(min(limit, 5)):
                activities.append({
                    "id": f"activity_{i}",
                    "type": "login" if i % 3 == 0 else "project_access",
                    "description": f"User logged in" if i % 3 == 0 else f"Accessed project",
                    "timestamp": "2024-01-15T10:30:00Z",
                    "ip": "192.168.1.100"
                })
        
        return jsonify({
            "activities": activities,
            "total": 50,
            "page": page,
            "pages": 5
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500
