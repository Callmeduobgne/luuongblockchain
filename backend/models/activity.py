"""
Activity Model for IBN Network
Tracks user activities and system events
"""

from datetime import datetime, timezone, timedelta
from bson import ObjectId
from config.database import Database


class Activity:
    def __init__(self):
        self.collection = Database.get_collection('activities')
    
    def log_activity(self, activity_data):
        """Log a new activity"""
        try:
            # Validate required fields
            required_fields = ['user_id', 'type', 'description']
            for field in required_fields:
                if field not in activity_data:
                    return {'success': False, 'message': f'Missing required field: {field}'}
            
            # Prepare activity document
            activity_doc = {
                'user_id': activity_data['user_id'],
                'user_name': activity_data.get('user_name', 'Unknown User'),
                'type': activity_data['type'],  # login, logout, create_project, deploy_chaincode, etc.
                'description': activity_data['description'],
                'details': activity_data.get('details', {}),
                'ip_address': activity_data.get('ip_address', ''),
                'user_agent': activity_data.get('user_agent', ''),
                'status': activity_data.get('status', 'success'),  # success, failed, pending
                'timestamp': datetime.now(timezone.utc),
                'metadata': {
                    'project_id': activity_data.get('project_id'),
                    'channel_id': activity_data.get('channel_id'),
                    'chaincode_id': activity_data.get('chaincode_id'),
                    'resource_type': activity_data.get('resource_type'),
                    'resource_id': activity_data.get('resource_id')
                }
            }
            
            if self.collection is not None:
                result = self.collection.insert_one(activity_doc)
                activity_doc['_id'] = result.inserted_id
                
                return {
                    'success': True,
                    'message': 'Activity logged successfully',
                    'activity': self._serialize_activity(activity_doc)
                }
            else:
                # Mock mode
                activity_doc['_id'] = ObjectId()
                return {
                    'success': True,
                    'message': 'Activity logged successfully (mock mode)',
                    'activity': self._serialize_activity(activity_doc)
                }
                
        except Exception as e:
            return {'success': False, 'message': f'Error logging activity: {str(e)}'}
    
    def get_recent_activities(self, limit=20, user_id=None, activity_type=None):
        """Get recent activities with optional filters"""
        try:
            if self.collection is not None:
                # Build query
                query = {}
                if user_id:
                    query['user_id'] = user_id
                if activity_type:
                    query['type'] = activity_type
                
                # Get activities sorted by timestamp (newest first)
                activities_cursor = self.collection.find(query).sort('timestamp', -1).limit(limit)
                activities = list(activities_cursor)
                
                return {
                    'success': True,
                    'activities': [self._serialize_activity(activity) for activity in activities]
                }
            else:
                # Mock activities for development
                mock_activities = self._generate_mock_activities(limit)
                return {
                    'success': True,
                    'activities': mock_activities
                }
                
        except Exception as e:
            return {'success': False, 'message': f'Error fetching activities: {str(e)}'}
    
    def get_user_activities(self, user_id, page=1, limit=10):
        """Get activities for a specific user with pagination"""
        try:
            if self.collection is not None:
                # Calculate pagination
                skip = (page - 1) * limit
                
                # Get user activities
                activities_cursor = self.collection.find(
                    {'user_id': user_id}
                ).sort('timestamp', -1).skip(skip).limit(limit)
                activities = list(activities_cursor)
                
                # Get total count
                total = self.collection.count_documents({'user_id': user_id})
                
                return {
                    'success': True,
                    'activities': [self._serialize_activity(activity) for activity in activities],
                    'pagination': {
                        'page': page,
                        'limit': limit,
                        'total': total,
                        'pages': (total + limit - 1) // limit
                    }
                }
            else:
                # Mock user activities
                mock_activities = self._generate_mock_activities(limit, user_id)
                return {
                    'success': True,
                    'activities': mock_activities,
                    'pagination': {
                        'page': 1,
                        'limit': 10,
                        'total': len(mock_activities),
                        'pages': 1
                    }
                }
                
        except Exception as e:
            return {'success': False, 'message': f'Error fetching user activities: {str(e)}'}
    
    def get_activity_stats(self, days=30):
        """Get activity statistics for the last N days"""
        try:
            if self.collection is not None:
                # Calculate date range
                end_date = datetime.now(timezone.utc)
                start_date = end_date - timedelta(days=days)
                
                # Total activities in period
                total_activities = self.collection.count_documents({
                    'timestamp': {'$gte': start_date, '$lte': end_date}
                })
                
                # Activities by type
                type_pipeline = [
                    {'$match': {'timestamp': {'$gte': start_date, '$lte': end_date}}},
                    {'$group': {'_id': '$type', 'count': {'$sum': 1}}},
                    {'$sort': {'count': -1}}
                ]
                type_stats = list(self.collection.aggregate(type_pipeline))
                
                # Activities by day
                daily_pipeline = [
                    {'$match': {'timestamp': {'$gte': start_date, '$lte': end_date}}},
                    {
                        '$group': {
                            '_id': {
                                'year': {'$year': '$timestamp'},
                                'month': {'$month': '$timestamp'},
                                'day': {'$dayOfMonth': '$timestamp'}
                            },
                            'count': {'$sum': 1}
                        }
                    },
                    {'$sort': {'_id': 1}}
                ]
                daily_stats = list(self.collection.aggregate(daily_pipeline))
                
                # Most active users
                user_pipeline = [
                    {'$match': {'timestamp': {'$gte': start_date, '$lte': end_date}}},
                    {'$group': {'_id': '$user_id', 'count': {'$sum': 1}, 'user_name': {'$first': '$user_name'}}},
                    {'$sort': {'count': -1}},
                    {'$limit': 10}
                ]
                user_stats = list(self.collection.aggregate(user_pipeline))
                
                return {
                    'success': True,
                    'stats': {
                        'total_activities': total_activities,
                        'period_days': days,
                        'activity_types': [{'type': item['_id'], 'count': item['count']} for item in type_stats],
                        'daily_activities': [
                            {
                                'date': f"{item['_id']['year']}-{item['_id']['month']:02d}-{item['_id']['day']:02d}",
                                'count': item['count']
                            } for item in daily_stats
                        ],
                        'most_active_users': [
                            {
                                'user_id': item['_id'],
                                'user_name': item['user_name'],
                                'activity_count': item['count']
                            } for item in user_stats
                        ]
                    }
                }
            else:
                # Mock stats
                return {
                    'success': True,
                    'stats': {
                        'total_activities': 156,
                        'period_days': days,
                        'activity_types': [
                            {'type': 'login', 'count': 45},
                            {'type': 'create_project', 'count': 23},
                            {'type': 'deploy_chaincode', 'count': 18},
                            {'type': 'create_channel', 'count': 12},
                            {'type': 'logout', 'count': 58}
                        ],
                        'daily_activities': [
                            {'date': '2024-01-01', 'count': 12},
                            {'date': '2024-01-02', 'count': 8},
                            {'date': '2024-01-03', 'count': 15}
                        ],
                        'most_active_users': [
                            {'user_id': 'user1', 'user_name': 'Admin User', 'activity_count': 45},
                            {'user_id': 'user2', 'user_name': 'Developer User', 'activity_count': 32}
                        ]
                    }
                }
                
        except Exception as e:
            return {'success': False, 'message': f'Error fetching activity stats: {str(e)}'}
    
    def delete_old_activities(self, days=90):
        """Delete activities older than specified days"""
        try:
            if self.collection is not None:
                cutoff_date = datetime.now(timezone.utc) - timedelta(days=days)
                result = self.collection.delete_many({'timestamp': {'$lt': cutoff_date}})
                
                return {
                    'success': True,
                    'message': f'Deleted {result.deleted_count} old activities',
                    'deleted_count': result.deleted_count
                }
            else:
                return {
                    'success': True,
                    'message': 'Old activities deleted successfully (mock mode)',
                    'deleted_count': 0
                }
                
        except Exception as e:
            return {'success': False, 'message': f'Error deleting old activities: {str(e)}'}
    
    def _generate_mock_activities(self, limit=20, user_id=None):
        """Generate mock activities for development"""
        import random
        
        activity_types = [
            'login', 'logout', 'create_project', 'update_project', 'delete_project',
            'create_channel', 'update_channel', 'deploy_chaincode', 'invoke_chaincode',
            'view_analytics', 'export_data', 'update_profile'
        ]
        
        descriptions = {
            'login': 'User logged into the system',
            'logout': 'User logged out of the system',
            'create_project': 'Created a new project',
            'update_project': 'Updated project settings',
            'delete_project': 'Deleted a project',
            'create_channel': 'Created a new channel',
            'update_channel': 'Updated channel configuration',
            'deploy_chaincode': 'Deployed chaincode to channel',
            'invoke_chaincode': 'Invoked chaincode function',
            'view_analytics': 'Viewed analytics dashboard',
            'export_data': 'Exported system data',
            'update_profile': 'Updated user profile'
        }
        
        mock_activities = []
        for i in range(limit):
            activity_type = random.choice(activity_types)
            mock_activity = {
                'id': str(ObjectId()),
                'user_id': user_id or f'user_{random.randint(1, 5)}',
                'user_name': f'User {random.randint(1, 10)}',
                'type': activity_type,
                'description': descriptions[activity_type],
                'status': random.choice(['success', 'success', 'success', 'failed']),  # Mostly success
                'timestamp': (datetime.now(timezone.utc) - timedelta(
                    hours=random.randint(0, 24 * 7)  # Last 7 days
                )).isoformat(),
                'details': {
                    'ip_address': f'192.168.1.{random.randint(1, 255)}',
                    'user_agent': 'Mozilla/5.0 (Mock Browser)'
                }
            }
            mock_activities.append(mock_activity)
        
        return mock_activities
    
    def _serialize_activity(self, activity):
        """Convert MongoDB activity document to JSON-serializable format"""
        if activity is None:
            return None
            
        serialized = {}
        for key, value in activity.items():
            if key == '_id':
                serialized['id'] = str(value)
            elif isinstance(value, datetime):
                serialized[key] = value.isoformat()
            elif isinstance(value, ObjectId):
                serialized[key] = str(value)
            else:
                serialized[key] = value
        
        return serialized
