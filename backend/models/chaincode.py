from bson import ObjectId
from datetime import datetime
from config.database import Database

class Chaincode:
    def __init__(self):
        self.collection = Database.get_collection('chaincodes')
    
    def create_chaincode(self, chaincode_data):
        """Create a new chaincode"""
        chaincode = {
            "name": chaincode_data["name"],
            "version": chaincode_data.get("version", "1.0.0"),
            "channel_id": ObjectId(chaincode_data["channel_id"]),
            "project_id": ObjectId(chaincode_data["project_id"]),
            "language": chaincode_data.get("language", "Go"),
            
            # Source code management
            "source_code": chaincode_data.get("source_code", ""),
            "package_id": None,
            "functions": chaincode_data.get("functions", []),
            
            # Deployment info
            "deployment_status": "Pending",
            "deployed_at": None,
            "deployed_by": ObjectId(chaincode_data["created_by"]),
            "endorsement_policy": chaincode_data.get("endorsement_policy", "OR('IbnMSP.peer')"),
            
            # Runtime metrics
            "invocations": [],
            "total_invocations": 0,
            "last_invocation": None,
            
            # Version history
            "versions": [{
                "version": chaincode_data.get("version", "1.0.0"),
                "deployed_at": datetime.utcnow(),
                "changes": "Initial deployment",
                "deployed_by": ObjectId(chaincode_data["created_by"])
            }],
            
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        result = self.collection.insert_one(chaincode)
        chaincode["_id"] = result.inserted_id
        return self._format_chaincode(chaincode)
    
    def get_chaincodes(self, page=1, limit=10, search="", channel_id=None, project_id=None):
        """Get chaincodes with pagination and search"""
        skip = (page - 1) * limit
        
        # Build search query
        query = {}
        if search:
            query["$or"] = [
                {"name": {"$regex": search, "$options": "i"}},
                {"language": {"$regex": search, "$options": "i"}}
            ]
        
        # Filter by channel if provided
        if channel_id:
            query["channel_id"] = ObjectId(channel_id)
        
        # Filter by project if provided
        if project_id:
            query["project_id"] = ObjectId(project_id)
        
        # Get chaincodes
        chaincodes = list(self.collection.find(query).skip(skip).limit(limit))
        total = self.collection.count_documents(query)
        
        return {
            "chaincodes": [self._format_chaincode(chaincode) for chaincode in chaincodes],
            "total": total,
            "page": page,
            "pages": (total + limit - 1) // limit
        }
    
    def get_chaincode_by_id(self, chaincode_id):
        """Get chaincode by ID"""
        try:
            chaincode = self.collection.find_one({"_id": ObjectId(chaincode_id)})
            return self._format_chaincode(chaincode) if chaincode else None
        except:
            return None
    
    def update_chaincode(self, chaincode_id, update_data):
        """Update chaincode"""
        update_data["updated_at"] = datetime.utcnow()
        
        try:
            result = self.collection.update_one(
                {"_id": ObjectId(chaincode_id)},
                {"$set": update_data}
            )
            
            if result.modified_count:
                return self.get_chaincode_by_id(chaincode_id)
            return None
        except:
            return None
    
    def delete_chaincode(self, chaincode_id):
        """Delete chaincode"""
        try:
            result = self.collection.delete_one({"_id": ObjectId(chaincode_id)})
            return result.deleted_count > 0
        except:
            return False
    
    def update_deployment_status(self, chaincode_id, status, deployed_by=None):
        """Update deployment status"""
        try:
            update_data = {
                "deployment_status": status,
                "updated_at": datetime.utcnow()
            }
            
            if status == "Deployed":
                update_data["deployed_at"] = datetime.utcnow()
                if deployed_by:
                    update_data["deployed_by"] = ObjectId(deployed_by)
            
            result = self.collection.update_one(
                {"_id": ObjectId(chaincode_id)},
                {"$set": update_data}
            )
            
            return result.modified_count > 0
        except:
            return False
    
    def add_invocation(self, chaincode_id, invocation_data):
        """Add chaincode invocation record"""
        try:
            invocation = {
                "function_name": invocation_data["function_name"],
                "timestamp": datetime.utcnow(),
                "user_id": ObjectId(invocation_data["user_id"]),
                "transaction_id": invocation_data.get("transaction_id", ""),
                "success": invocation_data.get("success", True),
                "execution_time": invocation_data.get("execution_time", 0)
            }
            
            result = self.collection.update_one(
                {"_id": ObjectId(chaincode_id)},
                {
                    "$push": {
                        "invocations": {
                            "$each": [invocation],
                            "$slice": -100  # Keep only last 100 invocations
                        }
                    },
                    "$inc": {"total_invocations": 1},
                    "$set": {
                        "last_invocation": datetime.utcnow(),
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            return result.modified_count > 0
        except:
            return False
    
    def get_invocation_history(self, chaincode_id, page=1, limit=10):
        """Get chaincode invocation history"""
        try:
            chaincode = self.collection.find_one({"_id": ObjectId(chaincode_id)})
            if not chaincode:
                return None
            
            invocations = chaincode.get("invocations", [])
            invocations.reverse()  # Most recent first
            
            start = (page - 1) * limit
            end = start + limit
            page_invocations = invocations[start:end]
            
            return {
                "invocations": page_invocations,
                "total": len(invocations),
                "page": page,
                "pages": (len(invocations) + limit - 1) // limit
            }
        except:
            return None
    
    def _format_chaincode(self, chaincode):
        """Format chaincode data for API response"""
        if not chaincode:
            return None
        
        chaincode["id"] = str(chaincode["_id"])
        del chaincode["_id"]
        
        # Format ObjectIds
        if "channel_id" in chaincode:
            chaincode["channel_id"] = str(chaincode["channel_id"])
        if "project_id" in chaincode:
            chaincode["project_id"] = str(chaincode["project_id"])
        if "deployed_by" in chaincode:
            chaincode["deployed_by"] = str(chaincode["deployed_by"])
        
        # Format invocations
        if "invocations" in chaincode:
            for invocation in chaincode["invocations"]:
                if "user_id" in invocation:
                    invocation["user_id"] = str(invocation["user_id"])
        
        # Format versions
        if "versions" in chaincode:
            for version in chaincode["versions"]:
                if "deployed_by" in version:
                    version["deployed_by"] = str(version["deployed_by"])
        
        # Add computed fields
        chaincode["function_count"] = len(chaincode.get("functions", []))
        
        return chaincode
