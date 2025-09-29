import logging
from typing import Dict, Any
from .fabric_connection import FabricConnection

logger = logging.getLogger(__name__)

class SimpleFabricService:
    def __init__(self):
        self.connection = FabricConnection()
        logger.info("✅ SimpleFabricService initialized")
    
    def get_network_status(self) -> Dict[str, Any]:
        return self.connection.get_network_status()
    
    def test_connection(self) -> Dict[str, Any]:
        return self.connection.test_connection()
    
    def get_health_status(self) -> Dict[str, Any]:
        return self.connection.get_health_status()
    
    def is_network_running(self) -> bool:
        return self.connection.is_network_running()
    
    def get_peers(self) -> Dict[str, Any]:
        status = self.get_network_status()
        peers = status.get("peers", [])
        return {
            "peers": peers,
            "total": len(peers)
        }
    
    def get_orderers(self) -> Dict[str, Any]:
        status = self.get_network_status()
        orderer = status.get("orderer", {})
        return {
            "orderers": [orderer] if orderer else [],
            "total": 1 if orderer else 0
        }
    
    def get_organizations(self) -> Dict[str, Any]:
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
        return {
            "organizations": organizations,
            "total": len(organizations)
        }
    
    def get_certificate_authorities(self) -> Dict[str, Any]:
        ca_list = [
            {
                "name": "ca.ibn.ictu.edu.vn",
                "url": "ca.ibn.ictu.edu.vn:7054",
                "status": "active"
            },
            {
                "name": "ca.partner1.ibn.ictu",
                "url": "ca.partner1.ibn.ictu:8054", 
                "status": "active"
            },
            {
                "name": "ca.partner2.ibn.ictu",
                "url": "ca.partner2.ibn.ictu:9054",
                "status": "active"
            }
        ]
        return {
            "certificate_authorities": ca_list,
            "total": len(ca_list)
        }
    
    def get_channel_info(self, channel_name: str) -> Dict[str, Any]:
        is_running = self.is_network_running()
        return {
            "name": channel_name,
            "status": "active" if is_running else "inactive",
            "peers": self.get_peers()["peers"],
            "block_height": self.connection._get_mock_block_height(),
            "organizations": ["IbnMSP", "Partner1MSP", "Partner2MSP"]
        }
    
    def setup_connection(self):
        logger.info("Connection already managed by FabricConnection singleton")
        
    @property
    def crypto_path(self) -> str:
        return "/mock/crypto/path"
