from bson import ObjectId
from datetime import datetime
from config.database import Database

class Project:
    def __init__(self):
        self.collection = Database.get_collection('projects')
    
    def create_project(self, project_data):
        """Create a new project"""
        project = {
            "name": project_data["name"],
            "description": project_data["description"],
            "members": [{
                "user_id": ObjectId(project_data["created_by"]),
                "role": "leader",
                "joined_at": datetime.utcnow()
            }],
            "channels": [],
            "chaincodes": [],
            "organizations": project_data.get("organizations", ["IbnMSP"]),
            "status": "Active",
            "settings": {
                "allow_cross_org_access": True,
                "require_approval": False,
                "max_members": 50
            },
            "metrics": {
                "total_transactions": 0,
                "last_activity": datetime.utcnow(),
                "completion_rate": 0
            },
            "created_by": ObjectId(project_data["created_by"]),
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        result = self.collection.insert_one(project)
        project["_id"] = result.inserted_id
        return self._format_project(project)
    
    def get_projects(self, page=1, limit=10, search="", user_id=None):
        """Get projects with pagination and search"""
        if self.collection is None:
            print("Warning: Projects collection is None")
            return {
                "projects": [],
                "total": 0,
                "page": page,
                "pages": 0
            }



        skip = (page - 1) * limit
        
        # Build search query
        query = {}
        if search:
            query["$or"] = [
                {"name": {"$regex": search, "$options": "i"}},
                {"description": {"$regex": search, "$options": "i"}}
            ]
        
        # Filter by user if provided
        if user_id:
            # Handle both old format (email strings) and new format (user objects)
            query["$or"] = query.get("$or", [])
            query["$or"].extend([
                {"created_by": user_id},  # Support email format
                {"members": user_id},     # Support email in array
                {"members.user_id": ObjectId(user_id) if ObjectId.is_valid(user_id) else user_id}  # Support ObjectId format
            ])
        
        # Get projects
        projects = list(self.collection.find(query).skip(skip).limit(limit))
        total = self.collection.count_documents(query)
        
        return {
            "projects": [self._format_project(project) for project in projects],
            "total": total,
            "page": page,
            "pages": (total + limit - 1) // limit
        }
    
    def get_project_by_id(self, project_id):
        """Get project by ID"""
        try:
            project = self.collection.find_one({"_id": ObjectId(project_id)})
            return self._format_project(project) if project else None
        except:
            return None
    
    def update_project(self, project_id, update_data):
        """Update project"""
        update_data["updated_at"] = datetime.utcnow()
        
        try:
            result = self.collection.update_one(
                {"_id": ObjectId(project_id)},
                {"$set": update_data}
            )
            
            if result.modified_count:
                return self.get_project_by_id(project_id)
            return None
        except:
            return None
    
    def delete_project(self, project_id):
        """Delete project"""
        try:
            result = self.collection.delete_one({"_id": ObjectId(project_id)})
            return result.deleted_count > 0
        except:
            return False
    
    def add_member(self, project_id, user_id, role="developer"):
        """Add member to project"""
        try:
            member = {
                "user_id": ObjectId(user_id),
                "role": role,
                "joined_at": datetime.utcnow()
            }
            
            result = self.collection.update_one(
                {"_id": ObjectId(project_id)},
                {"$push": {"members": member}}
            )
            
            return result.modified_count > 0
        except:
            return False
    
    def remove_member(self, project_id, user_id):
        """Remove member from project"""
        try:
            result = self.collection.update_one(
                {"_id": ObjectId(project_id)},
                {"$pull": {"members": {"user_id": ObjectId(user_id)}}}
            )
            
            return result.modified_count > 0
        except:
            return False
    
    def _format_project(self, project):
        """Format project data for API response"""
        if not project:
            return None
        
        project["id"] = str(project["_id"])
        del project["_id"]
        
        # Format ObjectIds in members (handle both old and new format)
        if "members" in project:
            formatted_members = []
            for member in project["members"]:
                if isinstance(member, str):
                    # Old format: email string
                    formatted_members.append(member)
                elif isinstance(member, dict):
                    # New format: object with user_id
                    member["user_id"] = str(member["user_id"])
                    formatted_members.append(member)
            project["members"] = formatted_members
        
        # Format created_by
        if "created_by" in project:
            project["created_by"] = str(project["created_by"])
        
        # Add computed fields
        project["member_count"] = len(project.get("members", []))
        project["channel_count"] = len(project.get("channels", []))
        project["chaincode_count"] = len(project.get("chaincodes", []))
        
        return project
