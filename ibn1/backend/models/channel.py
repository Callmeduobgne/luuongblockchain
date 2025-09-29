from bson import ObjectId
from datetime import datetime
from config.database import Database

class Channel:
    def __init__(self):
        self.collection = Database.get_collection('channels')
    
    def create_channel(self, channel_data):
        """Create a new channel"""
        channel = {
            "name": channel_data["name"],
            "fabric_channel_id": channel_data.get("fabric_channel_id", channel_data["name"]),
            "description": channel_data["description"],
            "project_id": ObjectId(channel_data["project_id"]),
            "organizations": channel_data.get("organizations", ["IbnMSP"]),
            "peers": channel_data.get("peers", []),
            "consensus": channel_data.get("consensus", "Solo"),
            "privacy": channel_data.get("privacy", "Private"),
            "status": "Active",
            
            # Hybrid Approach Fields
            "channel_type": channel_data.get("type", "standard"),  # standard, critical, enterprise
            "fabric_created": False,  # Will be updated if Fabric creation succeeds
            "deployment_mode": "database",  # database, fabric, hybrid
            
            # Blockchain data (synced from network)
            "block_height": 0,
            "total_transactions": 0,
            "last_block": {
                "number": 0,
                "hash": "",
                "timestamp": datetime.utcnow(),
                "transaction_count": 0
            },
            
            # Configuration
            "policies": {
                "endorsement": "OR('IbnMSP.peer')",
                "lifecycle": "MAJORITY Endorsement",
                "readers": ["IbnMSP.member"],
                "writers": ["IbnMSP.member"]
            },
            
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow(),
            "last_sync_at": None
        }
        
        result = self.collection.insert_one(channel)
        channel["_id"] = result.inserted_id
        return self._format_channel(channel)
    
    def get_channels(self, page=1, limit=10, search="", project_id=None):
        """Get channels with pagination and search"""
        skip = (page - 1) * limit
        
        # Build search query
        query = {}
        if search:
            query["$or"] = [
                {"name": {"$regex": search, "$options": "i"}},
                {"description": {"$regex": search, "$options": "i"}}
            ]
        
        # Filter by project if provided
        if project_id:
            query["project_id"] = ObjectId(project_id)
        
        # Get channels
        channels = list(self.collection.find(query).skip(skip).limit(limit))
        total = self.collection.count_documents(query)
        
        return {
            "channels": [self._format_channel(channel) for channel in channels],
            "total": total,
            "page": page,
            "pages": (total + limit - 1) // limit
        }
    
    def get_channel_by_id(self, channel_id):
        """Get channel by ID"""
        try:
            channel = self.collection.find_one({"_id": ObjectId(channel_id)})
            return self._format_channel(channel) if channel else None
        except Exception as e:
            print(f"Error updating channel: {e}")
            return None
    
    def get_channel_by_fabric_id(self, fabric_channel_id):
        """Get channel by Fabric channel ID"""
        channel = self.collection.find_one({"fabric_channel_id": fabric_channel_id})
        return self._format_channel(channel) if channel else None
    
    def update_channel(self, channel_id, update_data):
        """Update channel"""
        update_data["updated_at"] = datetime.utcnow()
        
        try:
            result = self.collection.update_one(
                {"_id": ObjectId(channel_id)},
                {"$set": update_data}
            )
            
            if result.modified_count:
                return self.get_channel_by_id(channel_id)
            return None
        except Exception as e:
            print(f"Error updating channel: {e}")
            return None
    
    def delete_channel(self, channel_id):
        """Delete channel"""
        try:
            result = self.collection.delete_one({"_id": ObjectId(channel_id)})
            return result.deleted_count > 0
        except Exception as e:
            print(f"Error deleting channel: {e}")
            return False
    
    def update_blockchain_data(self, channel_id, blockchain_data):
        """Update blockchain data from network sync"""
        try:
            update_data = {
                "block_height": blockchain_data.get("block_height", 0),
                "total_transactions": blockchain_data.get("total_transactions", 0),
                "last_block": blockchain_data.get("last_block", {}),
                "last_sync_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }
            
            result = self.collection.update_one(
                {"_id": ObjectId(channel_id)},
                {"$set": update_data}
            )
            
            return result.modified_count > 0
        except Exception as e:
            print(f"Error deleting channel: {e}")
            return False
    
    def get_channel_blocks(self, channel_id, page=1, limit=10):
        """Get channel blocks (mock data for now)"""
        # This would be replaced with actual blockchain query
        blocks = []
        for i in range(limit):
            block_number = 15432 - (page - 1) * limit - i
            if block_number > 0:
                blocks.append({
                    "number": block_number,
                    "hash": f"0x{hex(block_number)[2:].zfill(8)}...",
                    "transactions": 3 + (i % 5),
                    "timestamp": datetime.utcnow().isoformat()
                })
        
        return {
            "blocks": blocks,
            "total": 15432,
            "page": page,
            "pages": 1543
        }
    
    def get_channel_transactions(self, channel_id, page=1, limit=10):
        """Get channel transactions (mock data for now)"""
        # This would be replaced with actual blockchain query
        transactions = []
        for i in range(limit):
            tx_id = f"0x{hex(123456 + i)[2:].zfill(8)}..."
            transactions.append({
                "id": tx_id,
                "block": 15432 - i,
                "chaincode": "asset-transfer" if i % 2 == 0 else "supply-chain",
                "function": "CreateAsset" if i % 3 == 0 else "UpdateAsset",
                "timestamp": datetime.utcnow().isoformat()
            })
        
        return {
            "transactions": transactions,
            "total": 2847,
            "page": page,
            "pages": 285
        }
    
    def _format_channel(self, channel):
        """Format channel data for API response"""
        if not channel:
            return None
        
        channel["id"] = str(channel["_id"])
        del channel["_id"]
        
        # Format project_id
        if "project_id" in channel:
            channel["project_id"] = str(channel["project_id"])
        
        # Add computed fields
        channel["peer_count"] = len(channel.get("peers", []))
        channel["organization_count"] = len(channel.get("organizations", []))
        # Channel summary helpers
        channel["channel_id"] = channel.get("fabric_channel_id", channel.get("name"))
        # Genesis block number is 0 by definition
        channel["creation_block"] = 0
        
        return channel
