from flask import Blueprint, request, jsonify
from services.auth_service import AuthService
from models.project import Project

projects_bp = Blueprint('projects', __name__)
auth_service = AuthService()
project_model = Project()

@projects_bp.route('', methods=['GET'])
@auth_service.require_auth
def get_projects():
    """GET /api/v1/projects"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 10, type=int)
        search = request.args.get('search', '')
        
        # Get current user to filter projects
        current_user = auth_service.get_current_user()
        # Admin and users with project_management permission can see all projects
        if current_user["permissions"].get("project_management", False) or current_user["role"] == "admin":
            user_id = None  # See all projects
        else:
            user_id = current_user["email"]  # Use email to match seeded data
        
        result = project_model.get_projects(page, limit, search, user_id)
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@projects_bp.route('', methods=['POST'])
@auth_service.require_permission('can_manage_projects')
def create_project():
    """POST /api/v1/projects"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'description']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"message": f"{field} is required"}), 400
        
        # Add creator
        current_user = auth_service.get_current_user()
        data['created_by'] = current_user["id"]
        
        project = project_model.create_project(data)
        return jsonify(project), 201
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@projects_bp.route('/<project_id>', methods=['GET'])
@auth_service.require_auth
def get_project(project_id):
    """GET /api/v1/projects/:id"""
    try:
        project = project_model.get_project_by_id(project_id)
        if not project:
            return jsonify({"message": "Project not found"}), 404
        
        # Check if user has access to this project
        current_user = auth_service.get_current_user()
        if not current_user["permissions"].get("can_manage_projects", False):
            # Check if user is a member of this project
            user_is_member = any(
                member["user_id"] == current_user["id"] 
                for member in project.get("members", [])
            )
            if not user_is_member:
                return jsonify({"message": "Access denied"}), 403
        
        return jsonify(project), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@projects_bp.route('/<project_id>', methods=['PUT'])
@auth_service.require_permission('can_manage_projects')
def update_project(project_id):
    """PUT /api/v1/projects/:id"""
    try:
        data = request.get_json()
        
        # Remove fields that shouldn't be updated directly
        protected_fields = ['_id', 'id', 'created_by', 'created_at', 'members']
        for field in protected_fields:
            data.pop(field, None)
        
        project = project_model.update_project(project_id, data)
        if not project:
            return jsonify({"message": "Project not found or no changes made"}), 404
        
        return jsonify(project), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@projects_bp.route('/<project_id>', methods=['DELETE'])
@auth_service.require_permission('can_manage_projects')
def delete_project(project_id):
    """DELETE /api/v1/projects/:id"""
    try:
        success = project_model.delete_project(project_id)
        if not success:
            return jsonify({"message": "Project not found"}), 404
        
        return jsonify({
            "success": True,
            "message": "Project deleted successfully"
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@projects_bp.route('/<project_id>/members', methods=['POST'])
@auth_service.require_permission('can_manage_projects')
def add_project_member(project_id):
    """POST /api/v1/projects/:id/members"""
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('user_id'):
            return jsonify({"message": "user_id is required"}), 400
        
        role = data.get('role', 'developer')
        valid_roles = ['leader', 'developer', 'viewer']
        if role not in valid_roles:
            return jsonify({"message": "Invalid role"}), 400
        
        success = project_model.add_member(project_id, data['user_id'], role)
        if not success:
            return jsonify({"message": "Failed to add member"}), 400
        
        return jsonify({
            "success": True,
            "message": "Member added successfully"
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@projects_bp.route('/<project_id>/members/<user_id>', methods=['DELETE'])
@auth_service.require_permission('can_manage_projects')
def remove_project_member(project_id, user_id):
    """DELETE /api/v1/projects/:id/members/:userId"""
    try:
        success = project_model.remove_member(project_id, user_id)
        if not success:
            return jsonify({"message": "Failed to remove member"}), 400
        
        return jsonify({
            "success": True,
            "message": "Member removed successfully"
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@projects_bp.route('/<project_id>/analytics', methods=['GET'])
@auth_service.require_auth
def get_project_analytics(project_id):
    """GET /api/v1/projects/:id/analytics"""
    try:
        project = project_model.get_project_by_id(project_id)
        if not project:
            return jsonify({"message": "Project not found"}), 404
        
        # Check access permission
        current_user = auth_service.get_current_user()
        if not current_user["permissions"].get("can_view_analytics", False):
            user_is_member = any(
                member["user_id"] == current_user["id"] 
                for member in project.get("members", [])
            )
            if not user_is_member:
                return jsonify({"message": "Access denied"}), 403
        
        # Mock analytics data
        analytics = {
            "overview": {
                "total_channels": project.get("channel_count", 0),
                "total_chaincodes": project.get("chaincode_count", 0),
                "total_members": project.get("member_count", 0),
                "total_transactions": project.get("metrics", {}).get("total_transactions", 0)
            },
            "activity": {
                "last_7_days": [
                    {"date": "2024-01-15", "transactions": 45},
                    {"date": "2024-01-14", "transactions": 32},
                    {"date": "2024-01-13", "transactions": 28},
                    {"date": "2024-01-12", "transactions": 51},
                    {"date": "2024-01-11", "transactions": 38},
                    {"date": "2024-01-10", "transactions": 42},
                    {"date": "2024-01-09", "transactions": 35}
                ]
            },
            "performance": {
                "avg_response_time": 150,
                "success_rate": 98.5,
                "throughput": 25.3
            }
        }
        
        return jsonify(analytics), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500
