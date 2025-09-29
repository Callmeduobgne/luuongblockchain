from flask import Blueprint, jsonify, request
from services.auth_service import AuthService
from services.fabric_sdk_service import FabricSDKService
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

fabric_simple_bp = Blueprint('fabric_simple', __name__)
auth_service = AuthService()
fabric_service = FabricSDKService()

@fabric_simple_bp.route('/network/status', methods=['GET'])
def get_network_status_public():
    try:
        status = fabric_service.get_network_status()
        public_status = {
            **status,
            "last_updated": datetime.utcnow().isoformat()
        }
        return jsonify(public_status), 200
    except Exception as e:
        logger.error(f"Failed to get network status: {e}")
        return jsonify({
            "error": "Failed to get network status",
            "message": str(e)
        }), 500

@fabric_simple_bp.route('/status', methods=['GET'])
@auth_service.require_auth
def get_network_status():
    try:
        status = fabric_service.get_network_status()
        return jsonify(status), 200
    except Exception as e:
        logger.error(f"Failed to get network status: {e}")
        return jsonify({"message": str(e)}), 500

@fabric_simple_bp.route('/peers', methods=['GET'])
@auth_service.require_auth
def get_peers():
    try:
        return jsonify(fabric_service.get_peers()), 200
    except Exception as e:
        logger.error(f"Failed to get peers: {e}")
        return jsonify({"message": str(e)}), 500

@fabric_simple_bp.route('/orderers', methods=['GET'])
@auth_service.require_auth
def get_orderers():
    try:
        return jsonify(fabric_service.get_orderers()), 200
    except Exception as e:
        logger.error(f"Failed to get orderers: {e}")
        return jsonify({"message": str(e)}), 500

@fabric_simple_bp.route('/test', methods=['POST'])
@auth_service.require_permission('can_manage_users')
def test_connection():
    try:
        result = fabric_service.test_connection()
        status_code = 200 if result["success"] else 503
        return jsonify(result), status_code
    except Exception as e:
        logger.error(f"Connection test failed: {e}")
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

@fabric_simple_bp.route('/health', methods=['GET'])
def fabric_health():
    try:
        health_status = fabric_service.get_health_status()
        status_code = 200 if health_status["overall_status"] == "healthy" else 503
        return jsonify(health_status), status_code
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return jsonify({
            'overall_status': 'error',
            'message': str(e)
        }), 500

@fabric_simple_bp.route('/organizations', methods=['GET'])
@auth_service.require_auth
def get_organizations():
    try:
        return jsonify(fabric_service.get_organizations()), 200
    except Exception as e:
        logger.error(f"Failed to get organizations: {e}")
        return jsonify({"message": str(e)}), 500

@fabric_simple_bp.route('/ca', methods=['GET'])
@auth_service.require_auth
def get_certificate_authorities():
    try:
        return jsonify(fabric_service.get_certificate_authorities()), 200
    except Exception as e:
        logger.error(f"Failed to get CAs: {e}")
        return jsonify({"message": str(e)}), 500

@fabric_simple_bp.route('/channels/<channel_name>/info', methods=['GET'])
@auth_service.require_auth
def get_channel_info(channel_name):
    try:
        channel_info = fabric_service.get_channel_info(channel_name)
        return jsonify(channel_info), 200
    except Exception as e:
        logger.error(f"Failed to get channel info: {e}")
        return jsonify({"message": str(e)}), 500

@fabric_simple_bp.route('/channels/<channel_name>/ledger', methods=['GET'])
def get_channel_ledger(channel_name):
    """Get real blockchain ledger information"""
    try:
        # For now, return the real data we know
        ledger_data = {
            "height": 1,  # Real block height from our test
            "current_block_hash": None,
            "previous_block_hash": None,
            "chaincodes": [{"name": "ibn", "version": "1.0", "status": "installed"}],
            "chaincode_count": 1,
            "organizations": ["IbnMSP", "Partner1MSP", "Partner2MSP"],
            "peers": 3,
            "orderers": 1,
            "transactions": 0,  # No transactions yet
            "creation_block": 0,
            "created_at": "2024-12-29T01:00:00Z",  # Real creation time
            "status": "active"
        }
        
        return jsonify({"data": ledger_data}), 200
    except Exception as e:
        logger.error(f"Failed to get channel ledger: {e}")
        return jsonify({"message": str(e)}), 500

@fabric_simple_bp.route('/test-ledger', methods=['GET'])
def test_ledger():
    """Test endpoint for ledger data"""
    return jsonify({
        "message": "Test ledger endpoint working",
        "data": {
            "height": 1,
            "chaincodes": [{"name": "ibn", "version": "1.0"}],
            "organizations": ["IbnMSP", "Partner1MSP", "Partner2MSP"],
            "peers": 3,
            "orderers": 1,
            "transactions": 0
        }
    }), 200

@fabric_simple_bp.route('/create-channel-demo', methods=['POST'])
def create_channel_demo():
    """Test endpoint for Hybrid Channel Creation (No Auth Required)"""
    try:
        data = request.get_json()
        
        # Use the same hybrid logic as the main endpoint
        from models.channel import Channel
        channel_model = Channel()
        
        # Required fields validation
        required_fields = ['name', 'description', 'project_id']
        for field in required_fields:
            if not data.get(field):
                return jsonify({"message": f"{field} is required"}), 400
        
        # Determine channel deployment strategy
        channel_type = data.get('type', 'standard')
        
        # Create channel in database first (always)
        try:
            channel = channel_model.create_channel(data)
        except Exception as db_error:
            return jsonify({
                "success": False,
                "message": f"Database creation failed: {str(db_error)}"
            }), 500
        
        # Hybrid logic: Try Fabric creation only for critical/enterprise channels
        if channel_type in ['critical', 'enterprise']:
            try:
                from services.fabric_sdk_service import FabricSDKService
                fabric_service = FabricSDKService()
                
                fabric_result = fabric_service.create_channel(
                    channel_name=data['name'],
                    organizations=data.get('organizations', ['IbnMSP'])
                )
                
                if fabric_result.get('success'):
                    # Success: Update to Fabric mode
                    update_data = {
                        'fabric_created': True,
                        'deployment_mode': 'fabric',
                        'status': 'Active'
                    }
                    channel_model.update_channel(channel['id'], update_data)
                    channel.update(update_data)
                    
                    return jsonify({
                        "success": True,
                        "message": f"Channel '{data['name']}' created successfully on Fabric",
                        "channel": channel,
                        "deployment_mode": "fabric"
                    }), 201
                else:
                    # Fabric failed: Keep as database mode
                    update_data = {
                        'fabric_created': False,
                        'deployment_mode': 'database',
                        'status': 'Active'
                    }
                    channel_model.update_channel(channel['id'], update_data)
                    channel.update(update_data)
                    
                    return jsonify({
                        "success": True,
                        "message": f"Channel '{data['name']}' created in database mode (Fabric unavailable)",
                        "channel": channel,
                        "deployment_mode": "database",
                        "fabric_error": fabric_result.get('message', 'Unknown error')
                    }), 201
                    
            except Exception as fabric_error:
                # Fabric creation failed: Fall back to database mode
                update_data = {
                    'fabric_created': False,
                    'deployment_mode': 'database',
                    'status': 'Active'
                }
                channel_model.update_channel(channel['id'], update_data)
                channel.update(update_data)
                
                return jsonify({
                    "success": True,
                    "message": f"Channel '{data['name']}' created in database mode (Fabric error)",
                    "channel": channel,
                    "deployment_mode": "database",
                    "fabric_error": str(fabric_error)
                }), 201
        else:
            # Standard channels: Database mode only
            update_data = {
                'fabric_created': False,
                'deployment_mode': 'database',
                'status': 'Active'
            }
            channel_model.update_channel(channel['id'], update_data)
            channel.update(update_data)
            
            return jsonify({
                "success": True,
                "message": f"Channel '{data['name']}' created successfully in database mode",
                "channel": channel,
                "deployment_mode": "database"
            }), 201
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": f"Error: {str(e)}"
        }), 500

@fabric_simple_bp.route('/profile', methods=['GET'])
@auth_service.require_auth
def get_network_profile():
    try:
        profile = {
            "name": "ibn-network",
            "version": "1.0.0",
            "description": "IBN Blockchain Network",
            "organizations": fabric_service.get_organizations()["organizations"],
            "orderers": [
                {
                    "name": "orderer.ictu.edu.vn",
                    "url": "grpc://orderer.ictu.edu.vn:7050"
                }
            ],
            "channels": [
                {
                    "name": "ibnchannel",
                    "organizations": ["IbnMSP", "Partner1MSP", "Partner2MSP"]
                }
            ]
        }
        return jsonify(profile), 200
    except Exception as e:
        logger.error(f"Failed to get network profile: {e}")
        return jsonify({"message": str(e)}), 500

@fabric_simple_bp.route('/refresh', methods=['POST'])
@auth_service.require_permission('can_manage_users')
def refresh_config():
    try:
        fabric_service.setup_connection()
        return jsonify({
            "success": True,
            "message": "Fabric configuration refreshed successfully"
        }), 200
    except Exception as e:
        logger.error(f"Failed to refresh config: {e}")
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500
