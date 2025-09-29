import os
import json
import logging
from typing import Dict, Any, List, Optional
from pathlib import Path

logger = logging.getLogger(__name__)

# Try to use the original fabric SDK first
FABRIC_SDK_AVAILABLE = False
GATEWAY_AVAILABLE = False

# Force use gRPC client due to compatibility issues
FABRIC_SDK_AVAILABLE = False
GATEWAY_AVAILABLE = False
logger.info("🔄 Using gRPC client implementation due to SDK compatibility issues")

# Keep the original try block commented for reference
# try:
#     # Apply SHA256 patch before importing fabric SDK
#     from fabric_sha256_patch import *
#     from hfc.fabric import Client
#     # Gateway import may not be available in all versions
#     try:
#         from hfc.fabric_network import Gateway
#         GATEWAY_AVAILABLE = True
#     except ImportError:
#         GATEWAY_AVAILABLE = False
#         Gateway = None
#     # Optional user helpers (not available in all versions)
#     try:
#         # Some versions expose create_user/User in hfc.fabric.user
#         from hfc.fabric.user import create_user, User  # type: ignore
#     except Exception:
#         create_user = None  # type: ignore
#         User = None  # type: ignore
#     
#     FABRIC_SDK_AVAILABLE = True
#     logger.info("✅ Fabric SDK packages available")
# except Exception as e:
#     logger.warning(f"⚠️ Fabric SDK not available: {e}")
#     logger.info("🔄 Falling back to gRPC client implementation")
#     FABRIC_SDK_AVAILABLE = False
#     GATEWAY_AVAILABLE = False

class FabricSDKService:
    """Fabric SDK Service for full blockchain operations"""
    
    def __init__(self):
        if FABRIC_SDK_AVAILABLE:
            # Use original fabric SDK implementation
            self._initialize_original_sdk()
        else:
            # Use gRPC client fallback
            self._initialize_grpc_client()
    
    def _initialize_grpc_client(self):
        """Initialize using gRPC client fallback"""
        try:
            from fabric_grpc_client import FabricSDKService as GRPCService
            self.grpc_service = GRPCService()
            logger.info("✅ Initialized gRPC client fallback")
        except ImportError as e:
            logger.error(f"❌ Failed to import gRPC client: {e}")
            self.grpc_service = None
    
    def _initialize_original_sdk(self):
        """Initialize original fabric SDK"""
        # Use path that works in container environment
        self.network_path = '/app/fabric-network'
        # Use localhost connection profile
        self.connection_profile_path = '/app/fabric-network/connection-localhost.json'
        self._crypto_path = '/app/fabric-network/crypto-config-cryptogen'
        
        # Log paths for debugging
        logger.info(f"🔍 Fabric paths:")
        logger.info(f"   Network: {self.network_path}")
        logger.info(f"   Connection: {self.connection_profile_path}")
        logger.info(f"   Crypto: {self._crypto_path}")
        
        self.client = None
        self.gateway = None
        self.admin_user = None
        self.channel_name = "ibnchannel"
        
        # Network configuration - use container names for Docker network access
        self.orderer_url = "orderer.ictu.edu.vn:7050"
        self.peers = [
            "peer0.ibn.ictu.edu.vn:7051",  # peer0.ibn.ictu.edu.vn
            "peer0.partner1.ibn.ictu:7051",  # peer0.partner1.ibn.ictu
            "peer0.partner2.ibn.ictu:7051"   # peer0.partner2.ibn.ictu
        ]
        
        if os.getenv('SKIP_FABRIC_INIT', '0') == '1':
            logger.warning("Fabric SDK available but initialization skipped by SKIP_FABRIC_INIT=1")
        else:
            self._initialize_fabric_sdk()
    
    def _initialize_fabric_sdk(self):
        """Initialize Fabric SDK client"""
        try:
            logger.info("🚀 Initializing Fabric SDK...")
            logger.info(f"Init client with profile={self.connection_profile_path}")
            
            # Check if connection profile exists
            if not os.path.exists(self.connection_profile_path):
                raise FileNotFoundError(f"Connection profile not found: {self.connection_profile_path}")
            
            # Create client
            self.client = Client(net_profile=self.connection_profile_path)

            # Try to retrieve admin user directly from client for MSP 'IbnMSP'
            # fabric-sdk-py v1.0.0 exposes get_user(org_name, user_name)
            try:
                self.admin_user = self.client.get_user('IbnMSP', 'Admin')
            except Exception as user_err:
                logger.warning(f"Client.get_user fallback: {user_err}. Attempting to load cert/key from crypto materials...")
                # Fallback: load crypto materials (cert + private key) from mounted crypto-config
                materials = self._load_admin_crypto_materials()
                if materials is not None and 'certificate' in materials and 'private_key' in materials:
                    msp_id = materials.get('msp_id', 'IbnMSP')
                    # Try constructing an SDK user if helpers are available, otherwise store a minimal context
                    if create_user is not None:
                        try:
                            # Some SDKs accept key/cert kwargs; if not, this will be caught
                            self.admin_user = create_user('Admin', msp_id, state_store=None, msp_impl=None, key=materials['private_key'], cert=materials['certificate'])  # type: ignore
                        except Exception:
                            self.admin_user = {
                                'name': 'Admin',
                                'msp_id': msp_id,
                                'certificate': materials['certificate'],
                                'private_key': materials['private_key']
                            }
                    elif User is not None:
                        try:
                            self.admin_user = User('Admin', msp_id, materials['private_key'], materials['certificate'])  # type: ignore
                        except Exception:
                            self.admin_user = {
                                'name': 'Admin',
                                'msp_id': msp_id,
                                'certificate': materials['certificate'],
                                'private_key': materials['private_key']
                            }
                    else:
                        self.admin_user = {
                            'name': 'Admin',
                            'msp_id': msp_id,
                            'certificate': materials['certificate'],
                            'private_key': materials['private_key']
                        }
                    logger.info("🔐 Loaded Admin user context from crypto materials")
                else:
                    logger.warning("Crypto materials for Admin not found. Proceeding without admin user context")
            
            logger.info("✅ Fabric SDK initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize Fabric SDK: {e}")
            self.client = None
            self.admin_user = None

    def _load_admin_crypto_materials(self) -> Optional[Dict[str, str]]:
        """Load Admin cert and private key directly from crypto-config-cryptogen.
        Returns dict with certificate, private_key, msp_id or None if not found.
        """
        try:
            org_name = 'ibn.ictu.edu.vn'
            user_name = 'Admin'
            base = '/mnt/d/luong/ibn1/fabric-ibn-network/deployment-package/crypto-config-cryptogen'
            user_msp_path = f"{base}/peerOrganizations/{org_name}/users/{user_name}@{org_name}/msp"
            cert_dir = f"{user_msp_path}/signcerts"
            key_dir = f"{user_msp_path}/keystore"
            if not os.path.isdir(cert_dir) or not os.path.isdir(key_dir):
                return None
            cert_files = [f for f in os.listdir(cert_dir) if f.endswith('.pem')]
            key_files = [f for f in os.listdir(key_dir) if f.endswith('_sk') or f.endswith('.pem')]
            if not cert_files or not key_files:
                return None
            with open(os.path.join(cert_dir, cert_files[0]), 'r') as cf:
                certificate = cf.read()
            with open(os.path.join(key_dir, key_files[0]), 'r') as kf:
                private_key = kf.read()
            return {
                'certificate': certificate,
                'private_key': private_key,
                'msp_id': 'IbnMSP'
            }
        except Exception:
            return None
    
    def get_network_status(self) -> Dict[str, Any]:
        """Get comprehensive network status using SDK"""
        if not FABRIC_SDK_AVAILABLE:
            # Use gRPC client fallback
            if hasattr(self, 'grpc_service') and self.grpc_service:
                return self.grpc_service.get_network_status()
            return self._get_mock_status()
        
        if not self.client:
            return self._get_mock_status()
        
        try:
            # Get channel info
            channel = self.client.get_channel(self.channel_name)
            if not channel:
                return self._get_mock_status()
            
            # Get peer status
            peer_status = []
            for peer_endpoint in self.peers:
                try:
                    peer = self.client.get_peer(peer_endpoint)
                    peer_status.append({
                        "endpoint": peer_endpoint,
                        "status": "active" if peer else "inactive",
                        "organization": self._get_org_from_endpoint(peer_endpoint)
                    })
                except Exception:
                    peer_status.append({
                        "endpoint": peer_endpoint,
                        "status": "inactive",
                        "organization": self._get_org_from_endpoint(peer_endpoint)
                    })
            
            # Get orderer status
            orderer_status = "active" if self.client.get_orderer(self.orderer_url) else "inactive"
            
            return {
                "network_name": "ibn-network",
                "status": "running",
                "orderer": {
                    "endpoint": self.orderer_url,
                    "status": orderer_status
                },
                "peers": peer_status,
                "channels": [self.channel_name],
                "block_height": self._get_block_height(),
                "fabric_sdk": {
                    "status": "available",
                    "version": "2.5.9"
                }
            }
            
        except Exception as e:
            logger.error(f"Failed to get network status: {e}")
            return self._get_mock_status()
    
    def _get_org_from_endpoint(self, endpoint: str) -> str:
        """Get organization from peer endpoint"""
        if "7051" in endpoint or "ibn.ictu.edu.vn" in endpoint:
            return "IbnMSP"
        elif "8051" in endpoint or "partner1" in endpoint:
            return "Partner1MSP"
        elif "9051" in endpoint or "partner2" in endpoint:
            return "Partner2MSP"
        return "UnknownMSP"
    
    def _check_port(self, endpoint: str) -> bool:
        """Check if a port is accessible"""
        try:
            import socket
            host, port = endpoint.split(':')
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(3)
            result = sock.connect_ex((host, int(port)))
            sock.close()
            return result == 0
        except Exception:
            return False
    
    def _check_network_connectivity(self) -> bool:
        """Check if Fabric network is accessible"""
        try:
            orderer_ok = self._check_port(self.orderer_url)
            peers_ok = any(self._check_port(peer) for peer in self.peers)
            return orderer_ok and peers_ok
        except Exception:
            return False
    
    def _get_block_height(self) -> int:
        """Get current block height"""
        try:
            if self.client and self.admin_user:
                channel = self.client.get_channel(self.channel_name)
                if channel:
                    # This would require actual SDK call to get block height
                    # For now, return a reasonable mock value
                    return 10
        except Exception:
            pass
        return 0
    
    def _get_mock_status(self) -> Dict[str, Any]:
        """Fallback mock status when SDK is not available"""
        # Try to get basic connectivity status even without SDK
        network_status = "running" if self._check_network_connectivity() else "stopped"
        
        return {
            "network_name": "ibn-network",
            "status": network_status,
            "orderer": {
                "endpoint": self.orderer_url,
                "status": "active" if self._check_port(self.orderer_url) else "inactive"
            },
            "peers": [
                {
                    "endpoint": peer, 
                    "status": "active" if self._check_port(peer) else "inactive", 
                    "organization": self._get_org_from_endpoint(peer)
                }
                for peer in self.peers
            ],
            "channels": [self.channel_name],  # We know this channel exists
            "block_height": 10,  # Mock value since we can't query without SDK
            "fabric_sdk": {
                "status": "compatibility_issue",
                "version": "1.0.0",
                "note": "Network running but SDK has compatibility issues"
            }
        }
    
    def test_connection(self) -> Dict[str, Any]:
        """Test Fabric SDK connection"""
        if not FABRIC_SDK_AVAILABLE:
            # Use gRPC client fallback
            if hasattr(self, 'grpc_service') and self.grpc_service:
                return self.grpc_service.test_connection()
            
            # Even without SDK, check network connectivity
            network_running = self._check_network_connectivity()
            crypto_available = os.path.exists(self.connection_profile_path)
            
            return {
                "success": network_running and crypto_available,
                "message": "Fabric SDK has compatibility issues but network is accessible" if network_running else "Fabric SDK not available and network not accessible",
                "sdk_status": "compatibility_issue",
                "network_running": network_running,
                "crypto_materials": crypto_available,
                "connection_profile": os.path.exists(self.connection_profile_path)
            }
        
        if not self.client:
            return {
                "success": False,
                "message": "Fabric client not initialized",
                "sdk_status": "client_not_initialized"
            }
        
        try:
            # Test basic SDK operations
            status = self.get_network_status()
            
            return {
                "success": True,
                "message": "Fabric SDK connection successful",
                "network_status": status,
                "sdk_status": "connected"
            }
            
        except Exception as e:
            return {
                "success": False,
                "message": f"Fabric SDK connection failed: {str(e)}",
                "sdk_status": "connection_failed"
            }
    
    def get_health_status(self) -> Dict[str, Any]:
        """Get detailed health status"""
        if not FABRIC_SDK_AVAILABLE:
            # Use gRPC client fallback
            if hasattr(self, 'grpc_service') and self.grpc_service:
                return self.grpc_service.get_health_status()
            
            return {
                "overall_status": "unavailable",
                "sdk": {"status": "not_installed"},
                "network": {"status": "unknown"}
            }
        
        try:
            status = self.get_network_status()
            is_healthy = status.get("status") == "running"
            
            return {
                "overall_status": "healthy" if is_healthy else "unhealthy",
                "network": {
                    "running": is_healthy,
                    "message": "SDK connected" if is_healthy else "SDK connection issues"
                },
                "sdk": {
                    "client_initialized": self.client is not None,
                    "admin_user_setup": self.admin_user is not None,
                    "mode": "fabric_sdk"
                }
            }
            
        except Exception as e:
            return {
                "overall_status": "error",
                "message": str(e),
                "sdk": {"status": "error"}
            }
    
    def get_peers(self) -> Dict[str, Any]:
        """Get peer information"""
        if not FABRIC_SDK_AVAILABLE and hasattr(self, 'grpc_service') and self.grpc_service:
            return self.grpc_service.get_peers()
        
        status = self.get_network_status()
        return {
            "peers": status.get("peers", []),
            "total": len(status.get("peers", []))
        }
    
    def get_orderers(self) -> Dict[str, Any]:
        """Get orderer information"""
        if not FABRIC_SDK_AVAILABLE and hasattr(self, 'grpc_service') and self.grpc_service:
            return self.grpc_service.get_orderers()
        
        status = self.get_network_status()
        orderer = status.get("orderer", {})
        return {
            "orderers": [orderer] if orderer else [],
            "total": 1 if orderer else 0
        }
    
    def get_channel_info(self, channel_name: str) -> Dict[str, Any]:
        """Get channel information"""
        if not FABRIC_SDK_AVAILABLE and hasattr(self, 'grpc_service') and self.grpc_service:
            return self.grpc_service.get_channel_info(channel_name)
        
        status = self.get_network_status()
        return {
            "name": channel_name,
            "status": "active" if channel_name in status.get("channels", []) else "inactive",
            "peers": status.get("peers", []),
            "block_height": status.get("block_height", 0),
            "organizations": ["IbnMSP", "Partner1MSP", "Partner2MSP"]
        }
    
    def setup_connection(self):
        """Setup/reinitialize connection"""
        if FABRIC_SDK_AVAILABLE:
            self._initialize_fabric_sdk()
        else:
            if hasattr(self, 'grpc_service') and self.grpc_service:
                self.grpc_service.setup_connection()
            else:
                logger.warning("Cannot setup SDK connection - SDK not available")
    
    @property
    def crypto_path(self) -> str:
        """Get crypto materials path"""
        if not FABRIC_SDK_AVAILABLE and hasattr(self, 'grpc_service') and self.grpc_service:
            return self.grpc_service.crypto_path
        return self._crypto_path
    
    def create_channel(self, channel_name: str, organizations: list = None, orderer_url: str = None) -> Dict[str, Any]:
        """Create a new channel on Fabric network"""
        try:
            import subprocess
            import os
            
            if not organizations:
                organizations = ["IbnMSP"]
            
            logger.info(f"Creating channel {channel_name} with organizations: {organizations}")
            
            # Use docker exec to run peer commands inside the CLI container
            base_cmd = ["docker", "exec", "cli"]
            
            # Step 1: Generate channel transaction
            configtx_cmd = base_cmd + [
                "configtxgen", 
                "-profile", "IbnChannel",
                "-outputCreateChannelTx", f"/tmp/{channel_name}.tx",
                "-channelID", channel_name
            ]
            
            result = subprocess.run(configtx_cmd, capture_output=True, text=True, timeout=30)
            if result.returncode != 0:
                logger.error(f"Failed to generate channel tx: {result.stderr}")
                return {
                    "success": False, 
                    "message": f"Failed to generate channel transaction: {result.stderr}"
                }
            
            # Step 2: Create channel
            create_cmd = base_cmd + [
                "peer", "channel", "create",
                "-o", orderer_url or "orderer.ictu.edu.vn:7050",
                "-c", channel_name,
                "-f", f"/tmp/{channel_name}.tx",
                "--outputBlock", f"/tmp/{channel_name}.block",
                "--tls", "--cafile", 
                "/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem"
            ]
            
            result = subprocess.run(create_cmd, capture_output=True, text=True, timeout=60)
            if result.returncode != 0:
                logger.error(f"Failed to create channel: {result.stderr}")
                return {
                    "success": False,
                    "message": f"Failed to create channel: {result.stderr}"
                }
            
            # Step 3: Join peers to channel
            join_success = True
            join_errors = []
            
            for org in organizations:
                if org == "IbnMSP":
                    # Already configured for Ibn peer
                    join_cmd = base_cmd + [
                        "peer", "channel", "join",
                        "-b", f"/tmp/{channel_name}.block"
                    ]
                    
                    result = subprocess.run(join_cmd, capture_output=True, text=True, timeout=30)
                    if result.returncode != 0:
                        join_success = False
                        join_errors.append(f"Failed to join {org}: {result.stderr}")
                        logger.warning(f"Failed to join {org} to channel: {result.stderr}")
            
            if join_success:
                logger.info(f"Successfully created channel {channel_name}")
                return {
                    "success": True,
                    "message": f"Channel {channel_name} created successfully",
                    "channel_name": channel_name,
                    "organizations": organizations
                }
            else:
                return {
                    "success": False,
                    "message": f"Channel created but some peers failed to join: {'; '.join(join_errors)}"
                }
                
        except Exception as e:
            logger.error(f"Failed to create channel {channel_name}: {str(e)}")
            return {
                "success": False,
                "message": f"Error creating channel: {str(e)}"
            }