from flask import Blueprint, request, jsonify
import logging
from services.auth_service import AuthService
from models.channel import Channel

logger = logging.getLogger(__name__)

channels_bp = Blueprint('channels', __name__)
auth_service = AuthService()
channel_model = Channel()

@channels_bp.route('', methods=['GET'])
@auth_service.require_auth
def get_channels():
    """GET /api/v1/channels"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 10, type=int)
        search = request.args.get('search', '')
        project_id = request.args.get('project_id', '')
        
        result = channel_model.get_channels(page, limit, search, project_id if project_id else None)
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@channels_bp.route('', methods=['POST'])
@auth_service.require_permission('can_create_channel')
def create_channel():
    """POST /api/v1/channels"""
    try:
        data = request.get_json()
        
        # Validate required fields
        required_fields = ['name', 'description', 'project_id']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"message": f"{field} is required"}), 400
        
        # Create channel in database first
        channel = channel_model.create_channel(data)
        
        # Try to create channel on Fabric network
        try:
            from services.fabric_service import FabricService
            fabric_service = FabricService()
            
            fabric_result = fabric_service.create_channel(
                channel_name=data['name'],
                organizations=data.get('organizations', ['IbnMSP']),
                orderer_url="orderer.ictu.edu.vn:7050"
            )
            
            if fabric_result.get('success'):
                # Update channel status to Active
                channel_model.update_channel(channel['id'], {'status': 'Active'})
                channel['status'] = 'Active'
                channel['fabric_created'] = True
            else:
                # Keep in database but mark as Inactive
                channel_model.update_channel(channel['id'], {'status': 'Inactive'})
                channel['status'] = 'Inactive'
                channel['fabric_created'] = False
                
        except Exception as fabric_error:
            logger.warning(f"Failed to create channel on Fabric: {str(fabric_error)}")
            # Channel exists in DB but not on Fabric
            channel['fabric_created'] = False
            channel['fabric_error'] = str(fabric_error)
        
        return jsonify(channel), 201
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@channels_bp.route('/<channel_id>', methods=['GET'])
@auth_service.require_auth
def get_channel(channel_id):
    """GET /api/v1/channels/:id"""
    try:
        channel = channel_model.get_channel_by_id(channel_id)
        if not channel:
            return jsonify({"message": "Channel not found"}), 404
        
        return jsonify(channel), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@channels_bp.route('/<channel_id>', methods=['PUT'])
@auth_service.require_permission('can_create_channel')
def update_channel(channel_id):
    """PUT /api/v1/channels/:id"""
    try:
        data = request.get_json()
        
        # Remove fields that shouldn't be updated directly
        protected_fields = ['_id', 'id', 'fabric_channel_id', 'created_at', 'block_height', 'total_transactions']
        for field in protected_fields:
            data.pop(field, None)
        
        channel = channel_model.update_channel(channel_id, data)
        if not channel:
            return jsonify({"message": "Channel not found or no changes made"}), 404
        
        return jsonify(channel), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@channels_bp.route('/<channel_id>', methods=['DELETE'])
@auth_service.require_permission('can_create_channel')
def delete_channel(channel_id):
    """DELETE /api/v1/channels/:id"""
    try:
        success = channel_model.delete_channel(channel_id)
        if not success:
            return jsonify({"message": "Channel not found"}), 404
        
        return jsonify({
            "success": True,
            "message": "Channel deleted successfully"
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 400

@channels_bp.route('/<channel_id>/blocks', methods=['GET'])
@auth_service.require_auth
def get_channel_blocks(channel_id):
    """GET /api/v1/channels/:id/blocks"""
    try:
        channel = channel_model.get_channel_by_id(channel_id)
        if not channel:
            return jsonify({"message": "Channel not found"}), 404
        
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 10, type=int)
        
        result = channel_model.get_channel_blocks(channel_id, page, limit)
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@channels_bp.route('/<channel_id>/transactions', methods=['GET'])
@auth_service.require_auth
def get_channel_transactions(channel_id):
    """GET /api/v1/channels/:id/transactions"""
    try:
        channel = channel_model.get_channel_by_id(channel_id)
        if not channel:
            return jsonify({"message": "Channel not found"}), 404
        
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 10, type=int)
        
        result = channel_model.get_channel_transactions(channel_id, page, limit)
        return jsonify(result), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@channels_bp.route('/<channel_id>/sync', methods=['POST'])
@auth_service.require_permission('can_create_channel')
def sync_channel(channel_id):
    """POST /api/v1/channels/:id/sync"""
    try:
        channel = channel_model.get_channel_by_id(channel_id)
        if not channel:
            return jsonify({"message": "Channel not found"}), 404
        
        # Mock sync operation - in real implementation, this would sync with blockchain
        from services.fabric_service import FabricService
        fabric_service = FabricService()
        
        try:
            # Get channel info from blockchain
            channel_info = fabric_service.get_channel_info(channel["fabric_channel_id"])
            
            # Update blockchain data
            blockchain_data = {
                "block_height": channel_info.get("height", 0),
                "total_transactions": channel_info.get("height", 0) * 3,  # Mock calculation
                "last_block": {
                    "number": channel_info.get("height", 0),
                    "hash": channel_info.get("currentBlockHash", ""),
                    "timestamp": "2024-01-15T10:30:00Z",
                    "transaction_count": 3
                }
            }
            
            success = channel_model.update_blockchain_data(channel_id, blockchain_data)
            
            if success:
                return jsonify({
                    "success": True,
                    "message": "Channel synced successfully",
                    "data": blockchain_data
                }), 200
            else:
                return jsonify({
                    "success": False,
                    "message": "Failed to update channel data"
                }), 500
                
        except Exception as fabric_error:
            return jsonify({
                "success": False,
                "message": f"Fabric sync error: {str(fabric_error)}"
            }), 500
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500
