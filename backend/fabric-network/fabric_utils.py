"""
Hyperledger Fabric Network Utilities
Provides helper functions for Fabric network operations
"""

import os
import json
import logging
from pathlib import Path

logger = logging.getLogger(__name__)

class FabricNetworkUtils:
    def __init__(self, network_path=None):
        # Prefer environment variable set by Docker or host; fallback to repo-relative path
        env_network = os.getenv('FABRIC_NETWORK_PATH')
        self.network_path = env_network or (network_path or "../fabric-ibn-network")
        self.crypto_path = f"{self.network_path}/deployment-package/crypto-config-cryptogen"
        
    def check_network_running(self):
        """Check if Fabric network is running"""
        try:
            import docker
            client = docker.from_env()
            
            # Check for key containers
            required_containers = [
                "peer0.ibn.ictu.edu.vn",
                "orderer.ictu.edu.vn"
            ]
            
            running_containers = [c.name for c in client.containers.list()]
            
            for container in required_containers:
                if container not in running_containers:
                    return False, f"Container {container} not running"
            
            return True, "Network is running"
            
        except Exception as e:
            return False, f"Failed to check network status: {e}"
    
    def get_crypto_materials(self, org_name="ibn.ictu.edu.vn", user_name="Admin"):
        """Get crypto materials for user"""
        try:
            # Paths to certificates
            user_path = f"{self.crypto_path}/peerOrganizations/{org_name}/users/{user_name}@{org_name}/msp"
            cert_path = f"{user_path}/signcerts"
            key_path = f"{user_path}/keystore"
            
            # Check if paths exist
            if not os.path.exists(cert_path) or not os.path.exists(key_path):
                return None, f"Crypto materials not found for {user_name}@{org_name}"
            
            # Get certificate file
            cert_files = [f for f in os.listdir(cert_path) if f.endswith('.pem')]
            if not cert_files:
                return None, "Certificate file not found"
            
            # Get private key file
            key_files = [f for f in os.listdir(key_path) if f.endswith('_sk')]
            if not key_files:
                return None, "Private key file not found"
            
            # Read files
            with open(os.path.join(cert_path, cert_files[0]), 'r') as f:
                cert_pem = f.read()
            
            with open(os.path.join(key_path, key_files[0]), 'r') as f:
                private_key_pem = f.read()
            
            return {
                'certificate': cert_pem,
                'private_key': private_key_pem,
                'msp_id': 'IbnMSP' if 'ibn' in org_name else 'Partner1MSP'
            }, "Success"
            
        except Exception as e:
            return None, f"Failed to get crypto materials: {e}"
    
    def get_channel_config(self, channel_name="ibnchannel"):
        """Get channel configuration"""
        try:
            config_path = f"{self.network_path}/deployment-package/channel-artifacts"
            
            if not os.path.exists(config_path):
                return None, "Channel artifacts not found"
            
            # Look for channel configuration (generated as <CHANNEL_NAME>.tx)
            channel_tx = f"{config_path}/{channel_name}.tx"
            genesis_block = f"{config_path}/genesis.block"
            
            config = {
                'channel_name': channel_name,
                'channel_tx_exists': os.path.exists(channel_tx),
                'genesis_block_exists': os.path.exists(genesis_block),
                'config_path': config_path
            }
            
            return config, "Success"
            
        except Exception as e:
            return None, f"Failed to get channel config: {e}"
    
    def validate_connection_profile(self, profile_path):
        """Validate connection profile"""
        try:
            if not os.path.exists(profile_path):
                return False, "Connection profile file not found"
            
            with open(profile_path, 'r') as f:
                profile = json.load(f)
            
            # Check required fields
            required_fields = ['name', 'version', 'client', 'organizations', 'peers', 'orderers']
            
            for field in required_fields:
                if field not in profile:
                    return False, f"Missing required field: {field}"
            
            # Check if organizations have peers
            for org_name, org_config in profile['organizations'].items():
                if 'peers' not in org_config or not org_config['peers']:
                    return False, f"Organization {org_name} has no peers defined"
            
            return True, "Connection profile is valid"
            
        except json.JSONDecodeError:
            return False, "Invalid JSON in connection profile"
        except Exception as e:
            return False, f"Failed to validate connection profile: {e}"
    
    def get_chaincode_info(self):
        """Get information about deployed chaincodes"""
        try:
            chaincode_path = f"{self.network_path}/deployment-package/chaincode"
            
            if not os.path.exists(chaincode_path):
                return [], "Chaincode directory not found"
            
            chaincodes = []
            
            # Look for chaincode directories
            for item in os.listdir(chaincode_path):
                item_path = os.path.join(chaincode_path, item)
                if os.path.isdir(item_path):
                    # Check for Go chaincode
                    go_file = None
                    for file in os.listdir(item_path):
                        if file.endswith('.go'):
                            go_file = file
                            break
                    
                    if go_file:
                        chaincodes.append({
                            'name': item,
                            'language': 'golang',
                            'path': item_path,
                            'main_file': go_file
                        })
            
            return chaincodes, "Success"
            
        except Exception as e:
            return [], f"Failed to get chaincode info: {e}"
    
    def start_network(self):
        """Start the Fabric network"""
        try:
            import subprocess
            
            # Change to network directory
            network_script = f"{self.network_path}/deployment-package/ibn-network.sh"
            
            if not os.path.exists(network_script):
                return False, "Network start script not found"
            
            # Make script executable
            os.chmod(network_script, 0o755)
            
            # Run start command
            result = subprocess.run(
                [network_script, "start"],
                cwd=f"{self.network_path}/deployment-package",
                capture_output=True,
                text=True,
                timeout=300  # 5 minutes timeout
            )
            
            if result.returncode == 0:
                return True, "Network started successfully"
            else:
                return False, f"Failed to start network: {result.stderr}"
                
        except subprocess.TimeoutExpired:
            return False, "Network start timeout"
        except Exception as e:
            return False, f"Failed to start network: {e}"
    
    def stop_network(self):
        """Stop the Fabric network"""
        try:
            import subprocess
            
            network_script = f"{self.network_path}/deployment-package/ibn-network.sh"
            
            if not os.path.exists(network_script):
                return False, "Network stop script not found"
            
            # Run stop command
            result = subprocess.run(
                [network_script, "stop"],
                cwd=f"{self.network_path}/deployment-package",
                capture_output=True,
                text=True,
                timeout=60  # 1 minute timeout
            )
            
            if result.returncode == 0:
                return True, "Network stopped successfully"
            else:
                return False, f"Failed to stop network: {result.stderr}"
                
        except subprocess.TimeoutExpired:
            return False, "Network stop timeout"
        except Exception as e:
            return False, f"Failed to stop network: {e}"
    
    def get_network_logs(self, container_name=None):
        """Get network container logs"""
        try:
            import docker
            client = docker.from_env()
            
            if container_name:
                # Get logs for specific container
                try:
                    container = client.containers.get(container_name)
                    logs = container.logs(tail=100).decode('utf-8')
                    return logs, "Success"
                except docker.errors.NotFound:
                    return "", f"Container {container_name} not found"
            else:
                # Get logs for all Fabric containers
                fabric_containers = [
                    "peer0.ibn.ictu.edu.vn",
                    "orderer.ictu.edu.vn",
                    "cli"
                ]
                
                all_logs = {}
                for container_name in fabric_containers:
                    try:
                        container = client.containers.get(container_name)
                        logs = container.logs(tail=50).decode('utf-8')
                        all_logs[container_name] = logs
                    except docker.errors.NotFound:
                        all_logs[container_name] = f"Container {container_name} not found"
                
                return all_logs, "Success"
                
        except Exception as e:
            return {}, f"Failed to get logs: {e}"
