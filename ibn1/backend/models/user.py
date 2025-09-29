from bson import ObjectId
from werkzeug.security import check_password_hash
import bcrypt
from datetime import datetime, timedelta
from config.database import Database
from utils.password_validator import PasswordValidator
import os

class User:
    def __init__(self):
        self.collection = Database.get_collection('users')
    
    def create_user(self, user_data):
        """Create a new user"""
        try:
            # Validate required fields
            required_fields = ['name', 'email', 'password', 'role']
            for field in required_fields:
                if field not in user_data:
                    return {'success': False, 'message': f'Missing required field: {field}'}

            # Validate password via centralized validator (toggle by env)
            require_strong = os.getenv('REQUIRE_STRONG_PASSWORDS', 'false').lower() == 'true'
            min_len = int(os.getenv('PASSWORD_MIN_LENGTH', 8 if not require_strong else 12))
            validator = PasswordValidator(min_length=min_len)
            if require_strong:
                is_valid, errors = validator.validate_password(user_data['password'])
                if not is_valid:
                    return {'success': False, 'message': 'Password validation failed: ' + '; '.join(errors)}

            if self.collection is None:
                # Mock mode - return success without database
                mock_user = {
                    "_id": str(ObjectId()),
                    "email": user_data["email"],
                    "name": user_data["name"],
                    "role": user_data["role"],
                    "status": "Active",
                    "created_at": datetime.utcnow().isoformat()
                }
                return {'success': True, 'message': 'User created successfully (mock mode)', 'user': mock_user}

            # Check if user already exists
            if self.collection is not None and self.collection.find_one({'email': user_data['email']}):
                return {'success': False, 'message': 'User with this email already exists'}

            # Always hash with bcrypt for new users
            hashed = bcrypt.hashpw(user_data["password"].encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

            user = {
                "email": user_data["email"],
                "name": user_data["name"],
                "role": user_data["role"],  # admin, developer, leader
                "password_hash": hashed,
                "avatar": self._generate_avatar(user_data["name"]),
                "status": "Active",
                "fabric_identity": {
                    "msp_id": user_data.get("msp_id", "IbnMSP"),
                    "certificate": None,
                    "private_key": None,
                    "enrolled": False
                },
                "projects": [],
                "permissions": self._get_default_permissions(user_data["role"]),
                "last_login": None,
                "login_history": [],
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }

            if self.collection is not None:
                result = self.collection.insert_one(user)
                user["_id"] = result.inserted_id
                user.pop('password_hash', None)  # Remove password from response
                return {'success': True, 'message': 'User created successfully', 'user': self._format_user(user)}
            else:
                user["_id"] = str(ObjectId())
                user.pop('password_hash', None)
                return {'success': True, 'message': 'User created successfully (mock mode)', 'user': self._format_user(user)}

        except Exception as e:
            return {'success': False, 'message': f'Error creating user: {str(e)}'}
    
    def get_user_by_email(self, email):
        """Get user by email"""
        if self.collection is None:
            # Mock mode - return admin user for testing
            if email == "admin@ibn.com":
                return {
                    "id": "mock_admin_id",
                    "email": "admin@ibn.com",
                    "name": "Admin User",
                    "role": "admin",
                    "status": "Active",
                    "avatar": "AU",
                    "permissions": {
                        "user_management": True,
                        "project_management": True,
                        "channel_management": True,
                        "chaincode_management": True,
                        "system_admin": True,
                        "can_view_analytics": True,
                        "can_create_channel": True,
                        "can_deploy_chaincode": True,
                        "can_manage_users": True,
                        "can_manage_projects": True
                    }
                }
            return None

        user = self.collection.find_one({"email": email})
        return self._format_user(user) if user else None

    def get_user_by_email_for_auth(self, email):
        """Get user by email for authentication (includes password_hash)"""
        if self.collection is None:
            # Mock mode - return admin user with password hash for testing
            if email == "admin@ibn.com":
                # bcrypt hash for 'admin123' (generate dynamically to avoid missing import)
                mock_hash = bcrypt.hashpw("admin123".encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
                return {
                    "id": "mock_admin_id",
                    "email": "admin@ibn.com",
                    "name": "Admin User",
                    "role": "admin",
                    "status": "Active",
                    "password_hash": mock_hash,  # Default password
                    "avatar": "AU",
                    "permissions": {
                        "user_management": True,
                        "project_management": True,
                        "channel_management": True,
                        "chaincode_management": True,
                        "system_admin": True,
                        "can_view_analytics": True,
                        "can_create_channel": True,
                        "can_deploy_chaincode": True,
                        "can_manage_users": True,
                        "can_manage_projects": True
                    }
                }
            return None

        user = self.collection.find_one({"email": email})
        if user:
            # Format user object properly for authentication
            user["id"] = str(user["_id"])
            # Keep _id for database operations but also add id field
            return user
        return None
    
    def get_user_by_id(self, user_id):
        """Get user by ID"""
        try:
            user = self.collection.find_one({"_id": ObjectId(user_id)})
            return self._format_user(user) if user else None
        except:
            return None
    
    def get_users(self, page=1, limit=10, search=""):
        """Get users with pagination and search"""
        if self.collection is None:
            # Mock mode - return sample users
            mock_users = [
                {
                    "id": "mock_admin_id",
                    "email": "admin@ibn.com",
                    "name": "Admin User",
                    "role": "admin",
                    "status": "Active",
                    "avatar": "AU",
                    "last_login": "2 hours ago",
                    "permissions": {
                        "can_view_analytics": True,
                        "can_create_channel": True,
                        "can_deploy_chaincode": True,
                        "can_manage_users": True,
                        "can_manage_projects": True
                    }
                },
                {
                    "id": "mock_dev_id",
                    "email": "developer@ibn.com",
                    "name": "Developer User",
                    "role": "developer",
                    "status": "Active",
                    "avatar": "DU",
                    "last_login": "5 minutes ago",
                    "permissions": {
                        "can_view_analytics": False,
                        "can_create_channel": False,
                        "can_deploy_chaincode": True,
                        "can_manage_users": False,
                        "can_manage_projects": False
                    }
                },
                {
                    "id": "mock_leader_id",
                    "email": "leader@ibn.com",
                    "name": "Team Leader",
                    "role": "leader",
                    "status": "Active",
                    "avatar": "TL",
                    "last_login": "1 hour ago",
                    "permissions": {
                        "can_view_analytics": True,
                        "can_create_channel": True,
                        "can_deploy_chaincode": False,
                        "can_manage_users": False,
                        "can_manage_projects": True
                    }
                }
            ]

            # Apply search filter if provided
            if search:
                mock_users = [u for u in mock_users if search.lower() in u['name'].lower() or search.lower() in u['email'].lower()]

            # Apply pagination
            start = (page - 1) * limit
            end = start + limit
            paginated_users = mock_users[start:end]

            return {
                "users": paginated_users,
                "total": len(mock_users),
                "page": page,
                "limit": limit,
                "total_pages": (len(mock_users) + limit - 1) // limit
            }

        skip = (page - 1) * limit

        # Build search query
        query = {}
        if search:
            query = {
                "$or": [
                    {"name": {"$regex": search, "$options": "i"}},
                    {"email": {"$regex": search, "$options": "i"}}
                ]
            }
        
        # Get users
        users = list(self.collection.find(query).skip(skip).limit(limit))
        total = self.collection.count_documents(query)
        
        return {
            "users": [self._format_user(user) for user in users],
            "total": total,
            "page": page,
            "pages": (total + limit - 1) // limit
        }
    
    def update_user(self, user_id, update_data):
        """Update user"""
        update_data["updated_at"] = datetime.utcnow()
        
        # Hash password if provided
        if "password" in update_data:
            update_data["password_hash"] = bcrypt.hashpw(update_data["password"].encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
            del update_data["password"]
        
        try:
            result = self.collection.update_one(
                {"_id": ObjectId(user_id)},
                {"$set": update_data}
            )
            
            if result.modified_count:
                return self.get_user_by_id(user_id)
            return None
        except:
            return None
    
    def delete_user(self, user_id):
        """Delete user"""
        try:
            result = self.collection.delete_one({"_id": ObjectId(user_id)})
            return result.deleted_count > 0
        except Exception as e:
            print(f"Error deleting user: {e}")
            return False
    
    def verify_password(self, user, password):
        """Verify user password"""
        try:
            if "password_hash" not in user:
                raise KeyError("password_hash field not found in user object")
            stored_hash = user["password_hash"]
            # Support bcrypt hashes from seed data (start with $2a/$2b/$2y)
            if isinstance(stored_hash, str) and stored_hash.startswith(("$2a$", "$2b$", "$2y$")):
                try:
                    return bcrypt.checkpw(password.encode("utf-8"), stored_hash.encode("utf-8"))
                except Exception:
                    # Fallback to Werkzeug in case format is unexpected
                    return check_password_hash(stored_hash, password)
            # Default: Werkzeug (pbkdf2:sha256) hashes
            return check_password_hash(stored_hash, password)
        except Exception as e:
            print(f"Password verification error: {str(e)}")
            print(f"User object keys: {list(user.keys()) if user else 'None'}")
            raise
    
    def update_last_login(self, user_id, login_info):
        """Update last login information"""
        try:
            self.collection.update_one(
                {"_id": ObjectId(user_id)},
                {
                    "$set": {"last_login": datetime.utcnow()},
                    "$push": {
                        "login_history": {
                            "$each": [login_info],
                            "$slice": -10  # Keep only last 10 logins
                        }
                    }
                }
            )
        except Exception as e:
            print(f"Error updating last login: {e}")
            pass
    
    def _generate_avatar(self, name):
        """Generate avatar from name"""
        words = name.split()
        if len(words) >= 2:
            return f"{words[0][0]}{words[1][0]}".upper()
        return name[:2].upper()
    
    def _get_default_permissions(self, role):
        """Get default permissions based on role"""
        permissions = {
            "admin": {
                "can_create_channel": True,
                "can_deploy_chaincode": True,
                "can_manage_users": True,
                "can_manage_projects": True,
                "can_view_analytics": True
            },
            "leader": {
                "can_create_channel": True,
                "can_deploy_chaincode": False,
                "can_manage_users": False,
                "can_manage_projects": True,
                "can_view_analytics": True
            },
            "developer": {
                "can_create_channel": False,
                "can_deploy_chaincode": True,
                "can_manage_users": False,
                "can_manage_projects": False,
                "can_view_analytics": False
            }
        }
        return permissions.get(role, permissions["developer"])
    
    def _format_user(self, user):
        """Format user data for API response"""
        if not user:
            return None
        
        user["id"] = str(user["_id"])
        del user["_id"]
        if "password_hash" in user:
            del user["password_hash"]  # Never return password hash
        
        return user

    def get_user_stats(self):
        """Get user statistics"""
        try:
            if self.collection is not None:
                # Get total users
                total_users = self.collection.count_documents({})

                # Get active users
                active_users = self.collection.count_documents({'status': 'Active'})

                # Get inactive users
                inactive_users = total_users - active_users

                # Get recent users (last 30 days)
                thirty_days_ago = datetime.utcnow() - timedelta(days=30)
                recent_users = self.collection.count_documents({
                    'created_at': {'$gte': thirty_days_ago}
                })

                # Get role distribution
                pipeline = [
                    {'$group': {'_id': '$role', 'count': {'$sum': 1}}}
                ]
                role_stats = list(self.collection.aggregate(pipeline))
                role_distribution = {item['_id']: item['count'] for item in role_stats}

                return {
                    'success': True,
                    'stats': {
                        'total_users': total_users,
                        'active_users': active_users,
                        'inactive_users': inactive_users,
                        'recent_users': recent_users,
                        'role_distribution': role_distribution
                    }
                }
            else:
                # Mock stats for development
                return {
                    'success': True,
                    'stats': {
                        'total_users': 25,
                        'active_users': 20,
                        'inactive_users': 5,
                        'recent_users': 8,
                        'role_distribution': {
                            'admin': 2,
                            'leader': 5,
                            'developer': 18
                        }
                    }
                }

        except Exception as e:
            return {
                'success': False,
                'message': f'Error fetching user stats: {str(e)}'
            }
