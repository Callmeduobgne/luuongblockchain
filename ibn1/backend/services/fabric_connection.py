import os
import socket
import logging
from typing import Dict, Any, Optional
from dataclasses import dataclass
from threading import Lock

logger = logging.getLogger(__name__)

@dataclass
class NetworkConfig:
    orderer_host: str = "orderer.ictu.edu.vn"
    orderer_port: int = 7050
    peer_hosts: list = None
    peer_ports: list = None
    channel_name: str = "ibnchannel"
    network_name: str = "ibn-network"
    
    def __post_init__(self):
        if self.peer_hosts is None:
            self.peer_hosts = ["peer0.ibn.ictu.edu.vn", "peer0.partner1.ibn.ictu", "peer0.partner2.ibn.ictu"]
        if self.peer_ports is None:
            self.peer_ports = [7051, 8051, 9051]

class FabricConnection:
    _instance = None
    _lock = Lock()
    
    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if hasattr(self, '_initialized'):
            return
            
        self.config = NetworkConfig()
        self._network_status = None
        self._last_check = 0
        self._cache_duration = 30
        self._initialized = True
        logger.info("✅ FabricConnection initialized")
    
    def is_network_running(self) -> bool:
        import time
        current_time = time.time()
        
        if (current_time - self._last_check) < self._cache_duration and self._network_status is not None:
            return self._network_status
        
        try:
            orderer_ok = self._check_connection(self.config.orderer_host, self.config.orderer_port)
            peer_ok = any(self._check_connection(host, port) 
                         for host, port in zip(self.config.peer_hosts, self.config.peer_ports))
            
            self._network_status = orderer_ok and peer_ok
            self._last_check = current_time
            
            logger.info(f"Network status: orderer={orderer_ok}, peers={peer_ok}")
            return self._network_status
            
        except Exception as e:
            logger.error(f"Network check failed: {e}")
            self._network_status = False
            return False
    
    def _check_connection(self, host: str, port: int, timeout: int = 3) -> bool:
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(timeout)
            result = sock.connect_ex((host, port))
            sock.close()
            return result == 0
        except Exception:
            return False
    
    def get_network_status(self) -> Dict[str, Any]:
        is_running = self.is_network_running()
        
        peer_status = []
        for i, (host, port) in enumerate(zip(self.config.peer_hosts, self.config.peer_ports)):
            peer_ok = self._check_connection(host, port)
            peer_status.append({
                "name": f"peer{i}",
                "endpoint": f"{host}:{port}",
                "status": "active" if peer_ok else "inactive",
                "organization": f"Org{i+1}MSP"
            })
        
        orderer_ok = self._check_connection(self.config.orderer_host, self.config.orderer_port)
        
        return {
            "network_name": self.config.network_name,
            "status": "running" if is_running else "stopped",
            "orderer": {
                "endpoint": f"{self.config.orderer_host}:{self.config.orderer_port}",
                "status": "active" if orderer_ok else "inactive"
            },
            "peers": peer_status,
            "channels": [self.config.channel_name] if is_running else [],
            "block_height": self._get_real_block_height(),
            "fabric_sdk": {
                "status": "available" if is_running else "unavailable",
                "version": "2.x"
            }
        }
    
    def _get_real_block_height(self) -> int:
        """Get real block height from blockchain"""
        try:
            import subprocess
            import json
            
            # Get block height using docker exec cli peer channel getinfo
            cmd = [
                "docker", "exec", "cli", "peer", "channel", "getinfo", 
                "-c", self.config.channel_name
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
            if result.returncode == 0:
                # Parse the JSON output
                output_lines = result.stdout.strip().split('\n')
                for line in output_lines:
                    if 'Blockchain info:' in line:
                        json_str = line.split('Blockchain info: ')[1]
                        try:
                            data = json.loads(json_str)
                            return data.get('height', 1)
                        except json.JSONDecodeError:
                            pass
            return 1  # Default to 1 if parsing fails
        except Exception as e:
            logger.warning(f"Could not get real block height: {e}")
            return 1
    
    def _get_mock_block_height(self) -> int:
        """Fallback to mock data"""
        import time
        return int(time.time() / 60)
    
    def get_real_chaincode_info(self) -> Dict[str, Any]:
        """Get real chaincode information from blockchain"""
        try:
            import subprocess
            
            # Get installed chaincodes
            cmd = ["docker", "exec", "cli", "peer", "lifecycle", "chaincode", "queryinstalled"]
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
            
            chaincodes = []
            if result.returncode == 0:
                lines = result.stdout.strip().split('\n')
                for line in lines:
                    if 'Package ID:' in line and 'Label:' in line:
                        # Parse: Package ID: ibn_1.0:bd67af2f..., Label: ibn_1.0
                        parts = line.split(', ')
                        package_id = parts[0].split('Package ID: ')[1] if 'Package ID:' in parts[0] else ""
                        label = parts[1].split('Label: ')[1] if 'Label:' in parts[1] else ""
                        
                        if label:
                            chaincodes.append({
                                "name": label.split('_')[0],  # Extract name from label (ibn_1.0 -> ibn)
                                "version": label.split('_')[1] if '_' in label else "1.0",
                                "package_id": package_id,
                                "label": label,
                                "status": "installed"
                            })
            
            return {
                "count": len(chaincodes),
                "chaincodes": chaincodes,
                "message": f"Found {len(chaincodes)} installed chaincodes"
            }
        except Exception as e:
            logger.warning(f"Could not get real chaincode info: {e}")
            return {
                "count": 0,
                "chaincodes": [],
                "message": "Could not retrieve chaincode information"
            }
    
    def test_connection(self) -> Dict[str, Any]:
        is_running = self.is_network_running()
        
        return {
            "success": is_running,
            "message": "Network running" if is_running else "Network not accessible",
            "network_status": self.get_network_status(),
            "crypto_status": {
                "available": True,
                "message": "Mock crypto available"
            },
            "sdk_status": {
                "client_initialized": is_running,
                "admin_user_setup": is_running
            }
        }
    
    def get_health_status(self) -> Dict[str, Any]:
        is_running = self.is_network_running()
        
        return {
            "overall_status": "healthy" if is_running else "unhealthy",
            "network": {
                "running": is_running,
                "message": "Network accessible" if is_running else "Network not accessible"
            },
            "crypto_materials": {
                "available": True,
                "message": "Available"
            },
            "chaincodes": self.get_real_chaincode_info() if is_running else {
                "count": 0,
                "chaincodes": [],
                "message": "Inactive"
            },
            "sdk": {
                "client_initialized": is_running,
                "admin_user_setup": is_running,
                "mode": "simple_check"
            }
        }
