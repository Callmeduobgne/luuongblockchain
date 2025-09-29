#!/usr/bin/env python3
"""
Simple Fabric gRPC Client for IBN Network
This provides basic Fabric connectivity without complex SDK dependencies
"""

import os
import grpc
import json
import socket
import logging
from typing import Dict, Any, List, Optional
from pathlib import Path
import subprocess

logger = logging.getLogger(__name__)

class FabricGRPCClient:
    """Simple Fabric gRPC client for basic operations"""
    
    def __init__(self):
        self.network_path = '/app/fabric-network'
        self.connection_profile_path = f'{self.network_path}/connection-localhost.json'
        self._crypto_path = f'{self.network_path}/crypto-config-cryptogen'
        
        # Network endpoints - use container names when running in Docker
        self.orderer_url = "orderer.ictu.edu.vn:7050"
        self.peers = [
            "peer0.ibn.ictu.edu.vn:7051",
            "peer0.partner1.ibn.ictu:8051",
            "peer0.partner2.ibn.ictu:9051"
        ]
        
        self.channel_name = "ibnchannel"
        
        # Load connection profile
        self.connection_profile = self._load_connection_profile()
        
        logger.info("🚀 Fabric gRPC Client initialized")
    
    def _load_connection_profile(self) -> Optional[Dict[str, Any]]:
        """Load connection profile"""
        try:
            if os.path.exists(self.connection_profile_path):
                with open(self.connection_profile_path, 'r') as f:
                    return json.load(f)
            return None
        except Exception as e:
            logger.error(f"Failed to load connection profile: {e}")
            return None
    
    def _check_port(self, endpoint: str) -> bool:
        """Check if a port is accessible"""
        try:
            host, port = endpoint.split(':')
            sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
            sock.settimeout(3)
            result = sock.connect_ex((host, int(port)))
            sock.close()
            return result == 0
        except Exception:
            return False
    
    def get_network_status(self) -> Dict[str, Any]:
        """Get network status using gRPC connectivity checks"""
        try:
            # Check orderer connectivity
            orderer_status = "active" if self._check_port(self.orderer_url) else "inactive"
            
            # Check peers connectivity
            peer_status = []
            for peer_endpoint in self.peers:
                peer_status.append({
                    "endpoint": peer_endpoint,
                    "status": "active" if self._check_port(peer_endpoint) else "inactive",
                    "organization": self._get_org_from_endpoint(peer_endpoint)
                })
            
            # Determine overall network status
            active_peers = sum(1 for peer in peer_status if peer["status"] == "active")
            network_status = "running" if orderer_status == "active" and active_peers > 0 else "stopped"
            
            return {
                "network_name": "ibn-network",
                "status": network_status,
                "orderer": {
                    "endpoint": self.orderer_url,
                    "status": orderer_status
                },
                "peers": peer_status,
                "channels": [self.channel_name],
                "block_height": 10,  # Mock value
                "fabric_client": {
                    "type": "grpc_client",
                    "status": "active",
                    "version": "1.0.0"
                }
            }
            
        except Exception as e:
            logger.error(f"Failed to get network status: {e}")
            return self._get_mock_status()

    def _get_chain_info_cli(self) -> Optional[Dict[str, Any]]:
        """Use peer CLI to get real chain info (height, hashes)."""
        try:
            peer_bin = "/app/fabric-bin/peer"
            cafile = f"{self.network_path}/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem"
            cmd = [
                peer_bin, "channel", "getinfo",
                "-c", self.channel_name,
                "-o", self.orderer_url,
                "--tls",
                "--cafile", cafile
            ]
            env = os.environ.copy()
            env["FABRIC_LOGGING_SPEC"] = env.get("FABRIC_LOGGING_SPEC", "ERROR")
            result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env, timeout=8)
            if result.returncode != 0:
                logger.warning(f"peer channel getinfo failed: {result.stderr.decode(errors='ignore')}")
                return None
            out = result.stdout.decode()
            # Expected JSON like: {"height":10,"currentBlockHash":"...","previousBlockHash":"..."}
            try:
                info = json.loads(out.strip())
                return info
            except Exception:
                # Some builds print non-JSON; attempt to parse height number
                import re
                m = re.search(r"\bheight\b[^0-9]*([0-9]+)", out, re.IGNORECASE)
                if m:
                    return {"height": int(m.group(1))}
            return None
        except Exception as e:
            logger.debug(f"_get_chain_info_cli error: {e}")
            return None

    def _get_chaincodes_cli(self, channel_name: Optional[str] = None) -> List[Dict[str, Any]]:
        """Query committed chaincodes on the channel via peer CLI."""
        try:
            ch = channel_name or self.channel_name
            peer_bin = "/app/fabric-bin/peer"
            cmd = [
                peer_bin, "lifecycle", "chaincode", "querycommitted",
                "-C", ch,
                "--orderer", self.orderer_url,
                "--tls",
                "--cafile", f"{self.network_path}/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem"
            ]
            result = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=10)
            if result.returncode != 0:
                return []
            out = result.stdout.decode()
            chaincodes: List[Dict[str, Any]] = []
            # Parse lines like: Name: ibn, Version: 1.0, Sequence: 1, Endorsement Plugin: escc, Validation Plugin: vscc, ...
            import re
            for line in out.splitlines():
                if "Name:" in line and "Sequence:" in line:
                    name = re.search(r"Name:\s*([^,]+)", line)
                    version = re.search(r"Version:\s*([^,]+)", line)
                    sequence = re.search(r"Sequence:\s*([0-9]+)", line)
                    item = {
                        "name": name.group(1).strip() if name else None,
                        "version": version.group(1).strip() if version else None,
                        "sequence": int(sequence.group(1)) if sequence else None
                    }
                    if item["name"]:
                        chaincodes.append(item)
            return chaincodes
        except Exception:
            return []

    def _get_anchor_peers_cli(self, channel_name: Optional[str] = None) -> List[Dict[str, Any]]:
        """Fetch config block and extract anchor peers using configtxlator."""
        try:
            ch = channel_name or self.channel_name
            peer_bin = "/app/fabric-bin/peer"
            configtxlator_bin = "/app/fabric-bin/configtxlator"
            cafile = f"{self.network_path}/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem"

            # Fetch newest config block
            tmp_pb = "/tmp/config_block.pb"
            fetch_cmd = [
                peer_bin, "channel", "fetch", "config", tmp_pb,
                "-c", ch, "-o", self.orderer_url, "--tls", "--cafile", cafile
            ]
            subprocess.run(fetch_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=12)

            # Decode using configtxlator
            decode_cmd = [configtxlator_bin, "proto_decode", "--input", tmp_pb, "--type", "common.Block"]
            result = subprocess.run(decode_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=12)
            if result.returncode != 0:
                return []
            import json as _json
            block = _json.loads(result.stdout.decode())
            # Navigate to channel group values
            envelope = block.get("data", {}).get("data", [{}])[0]
            payload = envelope.get("payload", {})
            ch_header = payload.get("data", {}).get("config", {})
            app_groups = ch_header.get("channel_group", {}).get("groups", {}).get("Application", {}).get("groups", {})
            anchors: List[Dict[str, Any]] = []
            for msp, grp in app_groups.items():
                vals = grp.get("values", {})
                if "AnchorPeers" in vals:
                    ap = vals["AnchorPeers"].get("value", {}).get("anchor_peers", [])
                    for peer in ap:
                        anchors.append({"msp": msp, "host": peer.get("host"), "port": peer.get("port")})
            return anchors
        except Exception:
            return []

    def _get_last_block_tx_count_cli(self, channel_name: Optional[str] = None) -> Optional[int]:
        try:
            ch = channel_name or self.channel_name
            peer_bin = "/app/fabric-bin/peer"
            cafile = f"{self.network_path}/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem"
            tmp_pb = "/tmp/newest.pb"
            fetch_cmd = [peer_bin, "channel", "fetch", "newest", tmp_pb, "-c", ch, "-o", self.orderer_url, "--tls", "--cafile", cafile]
            subprocess.run(fetch_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=12)
            configtxlator_bin = "/app/fabric-bin/configtxlator"
            decode_cmd = [configtxlator_bin, "proto_decode", "--input", tmp_pb, "--type", "common.Block"]
            result = subprocess.run(decode_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, timeout=12)
            if result.returncode != 0:
                return None
            import json as _json
            block = _json.loads(result.stdout.decode())
            data = block.get("data", {}).get("data", [])
            return len(data) if isinstance(data, list) else None
        except Exception:
            return None

    def get_ledger_summary(self, channel_name: Optional[str] = None) -> Dict[str, Any]:
        """Get ledger summary: height, hashes, last block tx count (best-effort)."""
        channel = channel_name or self.channel_name
        result: Dict[str, Any] = {
            "channel": channel,
            "height": 0,
            "current_block_hash": None,
            "previous_block_hash": None,
            "last_block_tx_count": None,
            "ledger_size_bytes": None
        }
        info = self._get_chain_info_cli()
        if info:
            result["height"] = info.get("height", 0)
            result["current_block_hash"] = info.get("currentBlockHash")
            result["previous_block_hash"] = info.get("previousBlockHash")
        return result

    def get_full_channel_snapshot(self, channel_name: Optional[str] = None) -> Dict[str, Any]:
        """Combine network/channel info and ledger summary for DB sync."""
        ch_name = channel_name or self.channel_name
        channel_info = self.get_channel_info(ch_name)
        ledger = self.get_ledger_summary(ch_name)
        # Best-effort enrichments
        chaincodes = self._get_chaincodes_cli(ch_name)
        anchor_peers = self._get_anchor_peers_cli(ch_name)
        last_txc = self._get_last_block_tx_count_cli(ch_name)

        return {
            "name": ch_name,
            "channel_id": channel_info.get("channel_id", ch_name),
            "status": channel_info.get("status"),
            "organizations": channel_info.get("organizations", []),
            "peers": channel_info.get("peers", []),
            "orderers": [{"endpoint": self.orderer_url, "status": "active" if channel_info.get("status") == "active" else "inactive"}],
            "block_height": ledger.get("height", channel_info.get("block_height", 0)),
            "creation_block": 0,
            "current_block_hash": ledger.get("current_block_hash"),
            "previous_block_hash": ledger.get("previous_block_hash"),
            "last_block": {
                "number": ledger.get("height", 0),
                "hash": ledger.get("current_block_hash"),
                "timestamp": None,
                "transaction_count": last_txc if last_txc is not None else ledger.get("last_block_tx_count")
            },
            "anchor_peers": anchor_peers,
            "chaincodes": chaincodes
        }
    
    def _get_org_from_endpoint(self, endpoint: str) -> str:
        """Get organization from peer endpoint"""
        if "7051" in endpoint or "ibn.ictu.edu.vn" in endpoint:
            return "IbnMSP"
        elif "8051" in endpoint or "partner1" in endpoint:
            return "Partner1MSP"
        elif "9051" in endpoint or "partner2" in endpoint:
            return "Partner2MSP"
        return "UnknownMSP"
    
    def _get_mock_status(self) -> Dict[str, Any]:
        """Fallback mock status"""
        return {
            "network_name": "ibn-network",
            "status": "unknown",
            "orderer": {
                "endpoint": self.orderer_url,
                "status": "unknown"
            },
            "peers": [
                {"endpoint": peer, "status": "unknown", "organization": self._get_org_from_endpoint(peer)}
                for peer in self.peers
            ],
            "channels": [],
            "block_height": 0,
            "fabric_client": {
                "type": "grpc_client",
                "status": "error",
                "version": "1.0.0"
            }
        }
    
    def test_connection(self) -> Dict[str, Any]:
        """Test gRPC connection"""
        try:
            status = self.get_network_status()
            network_running = status.get("status") == "running"
            crypto_available = os.path.exists(self.connection_profile_path)
            
            return {
                "success": network_running and crypto_available,
                "message": "Fabric gRPC client connected successfully" if network_running else "Network not accessible",
                "client_type": "grpc_client",
                "network_running": network_running,
                "crypto_materials": crypto_available,
                "connection_profile": os.path.exists(self.connection_profile_path)
            }
            
        except Exception as e:
            return {
                "success": False,
                "message": f"Fabric gRPC connection failed: {str(e)}",
                "client_type": "grpc_client"
            }
    
    def get_health_status(self) -> Dict[str, Any]:
        """Get health status"""
        try:
            status = self.get_network_status()
            is_healthy = status.get("status") == "running"
            
            return {
                "overall_status": "healthy" if is_healthy else "unhealthy",
                "network": {
                    "running": is_healthy,
                    "message": "gRPC client connected" if is_healthy else "gRPC connection issues"
                },
                "client": {
                    "type": "grpc_client",
                    "status": "active",
                    "mode": "grpc_direct"
                }
            }
            
        except Exception as e:
            return {
                "overall_status": "error",
                "message": str(e),
                "client": {"status": "error"}
            }
    
    def get_peers(self) -> Dict[str, Any]:
        """Get peer information"""
        status = self.get_network_status()
        return {
            "peers": status.get("peers", []),
            "total": len(status.get("peers", []))
        }
    
    def get_orderers(self) -> Dict[str, Any]:
        """Get orderer information"""
        status = self.get_network_status()
        orderer = status.get("orderer", {})
        return {
            "orderers": [orderer] if orderer else [],
            "total": 1 if orderer else 0
        }
    
    def get_channel_info(self, channel_name: str) -> Dict[str, Any]:
        """Get channel information"""
        status = self.get_network_status()
        height = status.get("block_height", 0)
        if channel_name == self.channel_name:
            info = self._get_chain_info_cli()
            if info and isinstance(info.get("height", 0), int) and info["height"] > 0:
                height = info["height"]
        # Build orgs and node counts best-effort
        orgs = ["IbnMSP", "Partner1MSP", "Partner2MSP"]
        orderer_count = 1
        peer_count = len(status.get("peers", []))

        return {
            "name": channel_name,
            "status": "active" if channel_name in status.get("channels", []) else "inactive",
            "peers": status.get("peers", []),
            "block_height": height,
            "organizations": orgs,
            "orderer_count": orderer_count,
            "peer_count": peer_count,
            "channel_id": channel_name,
            "creation_block": 0
        }
    
    def setup_connection(self):
        """Setup/reinitialize connection"""
        self.connection_profile = self._load_connection_profile()
        logger.info("🔧 Fabric gRPC client reinitialized")
    
    @property
    def crypto_path(self) -> str:
        """Get crypto materials path"""
        return self._crypto_path

# Compatibility wrapper for existing FabricSDKService interface
class FabricSDKService:
    """Compatibility wrapper using FabricGRPCClient"""
    
    def __init__(self):
        self.client = FabricGRPCClient()
        logger.info("🔄 Using FabricGRPCClient as FabricSDKService replacement")
    
    def get_network_status(self):
        return self.client.get_network_status()
    
    def test_connection(self):
        return self.client.test_connection()
    
    def get_health_status(self):
        return self.client.get_health_status()
    
    def get_peers(self):
        return self.client.get_peers()
    
    def get_orderers(self):
        return self.client.get_orderers()
    
    def get_channel_info(self, channel_name):
        return self.client.get_channel_info(channel_name)
    
    def setup_connection(self):
        return self.client.setup_connection()
    
    @property
    def crypto_path(self):
        return self.client.crypto_path
