"""
Activity Service - Quản lý và log các hoạt động của user trong hệ thống
"""

from datetime import datetime
from config.database import Database
from bson import ObjectId
import traceback

class ActivityService:
    @staticmethod
    def log_activity(user_email, activity_type, description, category="system", details=None, ip_address=None):
        """
        Log một activity vào database
        
        Args:
            user_email (str): Email của user thực hiện action
            activity_type (str): Loại activity (login, logout, create_user, etc.)
            description (str): Mô tả chi tiết activity
            category (str): Danh mục (user, project, channel, chaincode, system)
            details (dict): Thông tin chi tiết bổ sung
            ip_address (str): IP address của user
        """
        try:
            activities_collection = Database.get_collection('activities')
            if activities_collection is None:
                print("Warning: Activities collection not available")
                return False
            
            activity_doc = {
                "user_email": user_email,
                "type": activity_type,
                "description": description,
                "category": category,
                "details": details or {},
                "ip_address": ip_address,
                "timestamp": datetime.utcnow(),
                "created_at": datetime.utcnow()
            }
            
            result = activities_collection.insert_one(activity_doc)
            return result.inserted_id is not None
            
        except Exception as e:
            print(f"Error logging activity: {e}")
            traceback.print_exc()
            return False
    
    @staticmethod
    def get_user_activities(user_email, limit=50, page=1):
        """
        Lấy activities của một user cụ thể
        """
        try:
            activities_collection = Database.get_collection('activities')
            if activities_collection is None:
                return []
            
            skip = (page - 1) * limit
            activities_cursor = activities_collection.find(
                {"user_email": user_email}
            ).sort("timestamp", -1).skip(skip).limit(limit)
            
            activities = []
            for activity in activities_cursor:
                activities.append({
                    "id": str(activity["_id"]),
                    "type": activity.get("type"),
                    "description": activity.get("description"),
                    "category": activity.get("category"),
                    "timestamp": activity.get("timestamp"),
                    "details": activity.get("details", {}),
                    "ip_address": activity.get("ip_address")
                })
            
            return activities
            
        except Exception as e:
            print(f"Error getting user activities: {e}")
            return []
    
    @staticmethod
    def get_recent_activities(limit=20):
        """
        Lấy các activities gần đây nhất của toàn hệ thống
        """
        try:
            activities_collection = Database.get_collection('activities')
            if activities_collection is None:
                return []
            
            activities_cursor = activities_collection.find().sort("timestamp", -1).limit(limit)
            
            activities = []
            for activity in activities_cursor:
                activities.append({
                    "id": str(activity["_id"]),
                    "user": activity.get("user_email"),
                    "type": activity.get("type"),
                    "description": activity.get("description"),
                    "category": activity.get("category"),
                    "timestamp": activity.get("timestamp"),
                    "details": activity.get("details", {})
                })
            
            return activities
            
        except Exception as e:
            print(f"Error getting recent activities: {e}")
            return []
    
    @staticmethod
    def get_activity_stats():
        """
        Lấy thống kê activities
        """
        try:
            activities_collection = Database.get_collection('activities')
            if activities_collection is None:
                return {
                    "total_activities": 0,
                    "today_activities": 0,
                    "user_activities": 0,
                    "system_activities": 0
                }
            
            # Total activities
            total = activities_collection.count_documents({})
            
            # Today's activities
            today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
            today_count = activities_collection.count_documents({
                "timestamp": {"$gte": today_start}
            })
            
            # User vs System activities
            user_count = activities_collection.count_documents({"category": "user"})
            system_count = activities_collection.count_documents({"category": "system"})
            
            return {
                "total_activities": total,
                "today_activities": today_count,
                "user_activities": user_count,
                "system_activities": system_count
            }
            
        except Exception as e:
            print(f"Error getting activity stats: {e}")
            return {
                "total_activities": 0,
                "today_activities": 0,
                "user_activities": 0,
                "system_activities": 0
            }

# Convenience functions
def log_user_login(user_email, ip_address=None, activity_type="login"):
    """Log user login activity"""
    if activity_type == "registration":
        description = f"User {user_email} registered and logged into the system"
        activity_type = "user_registration"
    else:
        description = f"User {user_email} logged into the system"
        activity_type = "user_login"

    return ActivityService.log_activity(
        user_email=user_email,
        activity_type=activity_type,
        description=description,
        category="user",
        ip_address=ip_address
    )

def log_user_logout(user_email, ip_address=None):
    """Log user logout activity"""
    return ActivityService.log_activity(
        user_email=user_email,
        activity_type="user_logout", 
        description=f"User {user_email} logged out of the system",
        category="user",
        ip_address=ip_address
    )

def log_project_created(user_email, project_name, ip_address=None):
    """Log project creation activity"""
    return ActivityService.log_activity(
        user_email=user_email,
        activity_type="project_created",
        description=f"Created new project '{project_name}'",
        category="project",
        details={"project_name": project_name},
        ip_address=ip_address
    )

def log_channel_viewed(user_email, channel_name, ip_address=None):
    """Log channel view activity"""
    return ActivityService.log_activity(
        user_email=user_email,
        activity_type="channel_viewed",
        description=f"Viewed channel '{channel_name}'",
        category="channel",
        details={"channel_name": channel_name},
        ip_address=ip_address
    )
