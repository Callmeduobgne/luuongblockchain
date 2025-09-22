from flask import Blueprint, request, jsonify
from services.auth_service import AuthService
from services.fabric_service import FabricService
from exceptions import NetworkStatusError, ChaincodeDeploymentError
from utils.error_handler import format_error_response, log_network_event
import subprocess
import os
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

fabric_bp = Blueprint('fabric', __name__)
auth_service = AuthService()
fabric_service = FabricService()

@fabric_bp.route('/network/status', methods=['GET'])
def get_network_status_public():
    """GET /api/v1/fabric/network/status - Public network status without auth"""
    try:
        # Get base network status from fabric service
        status = fabric_service.get_network_status()
        
        # Return simplified status for public access
        public_status = {
            "network_name": status.get("network_name", "ibn-network"),
            "status": status.get("status", "unknown"),
            "orderer": {
                "status": status.get("orderer", {}).get("status", "unknown"),
                "endpoint": status.get("orderer", {}).get("endpoint", "")
            },
            "peers": status.get("peers", []),
            "channels": status.get("channels", []),
            "block_height": status.get("block_height", 0),
            "fabric_sdk": {
                "status": status.get("fabric_sdk", {}).get("status", "unknown"),
                "version": status.get("fabric_sdk", {}).get("version", "")
            },
            "last_updated": datetime.utcnow().isoformat()
        }
        
        return jsonify(public_status), 200
        
    except Exception as e:
        logger.error(f"Failed to get public network status: {e}")
        return jsonify({
            "error": "Failed to get network status",
            "message": str(e)
        }), 500

@fabric_bp.route('/status', methods=['GET'])
@auth_service.require_auth
def get_network_status():
    """GET /api/v1/fabric/status - Enhanced network status with detailed monitoring"""
    try:
        # Get base network status from fabric service
        status = fabric_service.get_network_status()
        
        # Enhance with additional monitoring data
        enhanced_status = {
            **status,
            "monitoring": {
                "peer_health": _check_peer_health(status.get("peers", [])),
                "orderer_health": _check_orderer_health(status.get("orderer", {})),
                "channel_sync": _check_channel_sync(status.get("peers", [])),
                "chaincode_deployment": _get_chaincode_deployment_status()
            }
        }
        
        return jsonify(enhanced_status), 200
        
    except Exception as e:
        logger.error(f"Failed to get network status: {e}")
        log_network_event("NETWORK_STATUS_ERROR", f"Failed to get network status: {e}")
        return format_error_response(NetworkStatusError("Failed to get network status", details=str(e)))

def _check_peer_health(peers):
    """Check health status of all peers"""
    health_status = []
    for peer in peers:
        health_status.append({
            "endpoint": peer.get("endpoint"),
            "organization": peer.get("organization"),
            "status": peer.get("status"),
            "ledger_height": peer.get("ledger_height", 0),
            "channels_joined": len(peer.get("joinedChannels", [])),
            "chaincodes_installed": peer.get("chaincodes", 0)
        })
    return health_status

def _check_orderer_health(orderer):
    """Check orderer health"""
    return {
        "endpoint": orderer.get("endpoint"),
        "status": orderer.get("status"),
        "block_height": orderer.get("blockHeight", 0),
        "consensus_type": orderer.get("consensusType", "Solo")
    }

def _check_channel_sync(peers):
    """Check if all peers are synced on channels"""
    sync_status = {}
    for peer in peers:
        for channel in peer.get("joinedChannels", []):
            if channel not in sync_status:
                sync_status[channel] = []
            sync_status[channel].append({
                "peer": peer.get("endpoint"),
                "organization": peer.get("organization"),
                "height": peer.get("ledger_height", 0)
            })
    return sync_status

def _get_chaincode_deployment_status():
    """Get status of all deployed chaincodes"""
    try:
        # This would query actual chaincode status
        # For now, return mock data
        return [
            {
                "name": "asset-transfer",
                "version": "1.0",
                "channel": "ibnchannel",
                "status": "Active",
                "peers_deployed": 3
            },
            {
                "name": "voting-system", 
                "version": "1.2",
                "channel": "voting-channel",
                "status": "Active",
                "peers_deployed": 2
            }
        ]
    except Exception as e:
        logger.error(f"Failed to get chaincode deployment status: {e}")
        log_network_event("CHAINCODE_STATUS_ERROR", f"Failed to get chaincode deployment status: {e}")
        return []

@fabric_bp.route('/peers', methods=['GET'])
@auth_service.require_auth
def get_peers():
    """GET /api/v1/fabric/peers"""
    try:
        status = fabric_service.get_network_status()
        peers = status.get("peers", [])
        
        return jsonify({
            "peers": peers,
            "total": len(peers)
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@fabric_bp.route('/orderers', methods=['GET'])
@auth_service.require_auth
def get_orderers():
    """GET /api/v1/fabric/orderers"""
    try:
        status = fabric_service.get_network_status()
        orderer = status.get("orderer", {})
        
        return jsonify({
            "orderers": [orderer] if orderer else [],
            "total": 1 if orderer else 0
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@fabric_bp.route('/test', methods=['POST'])
@auth_service.require_permission('can_manage_users')
def test_connection():
    """POST /api/v1/fabric/test"""
    try:
        # Check if network is running by looking for docker compose services
        try:
            result = subprocess.run([
                "docker", "ps", "--format", "{{.Names}}"
            ], capture_output=True, text=True, timeout=10)
            names = result.stdout.splitlines()
            is_running = any("orderer" in n or "peer0" in n for n in names)
            message = "running" if is_running else "not running"
        except Exception:
            is_running = False
            message = "docker not accessible"

        if not is_running:
            return jsonify({
                'success': False,
                'message': f'Network not running: {message}',
                'network_status': 'offline'
            }), 503

        # Test connection to network
        status = fabric_service.get_network_status()

        # Get crypto materials status (simple filesystem check)
        crypto_path = fabric_service.crypto_path
        has_crypto = os.path.isdir(crypto_path)
        crypto_message = "found" if has_crypto else "missing"

        return jsonify({
            'success': True,
            'message': 'Connection test successful',
            'network_status': status,
            'crypto_status': {
                'available': has_crypto,
                'message': crypto_message
            },
            'sdk_status': {
                'client_initialized': fabric_service.client is not None,
                'admin_user_setup': fabric_service.admin_user is not None
            }
        }), 200

    except Exception as e:
        logger.error(f"Connection test failed: {e}")
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

@fabric_bp.route('/profile', methods=['GET'])
@auth_service.require_auth
def get_network_profile():
    """GET /api/v1/fabric/profile"""
    try:
        profile = {
            "name": "ibn-network",
            "version": "1.0.0",
            "description": "IBN Blockchain Network",
            "organizations": [
                {
                    "name": "IbnMSP",
                    "mspid": "IbnMSP",
                    "peers": ["peer0.ibn.ictu.edu.vn:7051"],
                    "ca": "ca.ibn.ictu.edu.vn:7054"
                },
                {
                    "name": "Partner1MSP",
                    "mspid": "Partner1MSP",
                    "peers": ["peer0.partner1.ibn.ictu:8051"],
                    "ca": "ca.partner1.ibn.ictu:8054"
                },
                {
                    "name": "Partner2MSP",
                    "mspid": "Partner2MSP",
                    "peers": ["peer0.partner2.ibn.ictu:9051"],
                    "ca": "ca.partner2.ibn.ictu:9054"
                }
            ],
            "orderers": [
                {
                    "name": "orderer.ictu.edu.vn",
                    "url": "grpc://localhost:7050"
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
        return jsonify({"message": str(e)}), 500

@fabric_bp.route('/refresh', methods=['POST'])
@auth_service.require_permission('can_manage_users')
def refresh_config():
    """POST /api/v1/fabric/refresh"""
    try:
        # Mock refresh operation
        fabric_service.setup_connection()
        
        return jsonify({
            "success": True,
            "message": "Fabric configuration refreshed successfully"
        }), 200
        
    except Exception as e:
        return jsonify({
            "success": False,
            "message": str(e)
        }), 500

@fabric_bp.route('/channels/<channel_name>/info', methods=['GET'])
@auth_service.require_auth
def get_channel_info(channel_name):
    """GET /api/v1/fabric/channels/:name/info"""
    try:
        channel_info = fabric_service.get_channel_info(channel_name)
        return jsonify(channel_info), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@fabric_bp.route('/organizations', methods=['GET'])
@auth_service.require_auth
def get_organizations():
    """GET /api/v1/fabric/organizations"""
    try:
        organizations = [
            {
                "name": "IbnMSP",
                "mspid": "IbnMSP",
                "peers": 1,
                "ca": "ca.ibn.ictu.edu.vn:7054",
                "status": "active"
            },
            {
                "name": "Partner1MSP",
                "mspid": "Partner1MSP",
                "peers": 1,
                "ca": "ca.partner1.ibn.ictu:8054",
                "status": "active"
            },
            {
                "name": "Partner2MSP",
                "mspid": "Partner2MSP",
                "peers": 1,
                "ca": "ca.partner2.ibn.ictu:9054",
                "status": "active"
            }
        ]
        
        return jsonify({
            "organizations": organizations,
            "total": len(organizations)
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@fabric_bp.route('/ca', methods=['GET'])
@auth_service.require_auth
def get_certificate_authorities():
    """GET /api/v1/fabric/ca"""
    try:
        status = fabric_service.get_network_status()
        ca_list = status.get("ca", [])
        
        # Convert single CA to list format if needed
        if isinstance(ca_list, dict):
            ca_list = [ca_list]
        
        return jsonify({
            "certificate_authorities": ca_list,
            "total": len(ca_list)
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@fabric_bp.route('/health', methods=['GET'])
def fabric_health():
    """GET /api/v1/fabric/health - Check Fabric network health"""
    try:
        # Check network status via docker
        try:
            result = subprocess.run(["docker", "ps", "--format", "{{.Names}}"], capture_output=True, text=True, timeout=10)
            names = result.stdout.splitlines()
            is_running = any("orderer" in n or "peer0" in n for n in names)
            network_message = "running" if is_running else "not running"
        except Exception as _:
            is_running = False
            network_message = "docker not accessible"

        # Get crypto materials (filesystem check)
        crypto_path = fabric_service.crypto_path
        has_crypto = os.path.isdir(crypto_path)
        crypto_message = "found" if has_crypto else "missing"

        # Get chaincode info (mock)
        chaincodes = [
            {"name": "ibn", "version": "1.0", "channel": "ibnchannel"}
        ]
        chaincode_message = "mocked"

        health_status = {
            'overall_status': 'healthy' if is_running else 'unhealthy',
            'network': {
                'running': is_running,
                'message': network_message
            },
            'crypto_materials': {
                'available': has_crypto,
                'message': crypto_message
            },
            'chaincodes': {
                'count': len(chaincodes),
                'list': chaincodes,
                'message': chaincode_message
            },
            'sdk': {
                'client_initialized': fabric_service.client is not None,
                'admin_user_setup': fabric_service.admin_user is not None
            }
        }

        status_code = 200 if is_running else 503
        return jsonify(health_status), status_code

    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return jsonify({
            'overall_status': 'error',
            'message': str(e)
        }), 500
