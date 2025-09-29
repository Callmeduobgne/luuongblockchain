from flask import Blueprint, request, jsonify
from services.auth_service import AuthService
from models.user import User
from models.project import Project
from models.channel import Channel
from models.chaincode import Chaincode
from models.activity import Activity
from datetime import datetime, timedelta, timezone
import calendar
import logging

logger = logging.getLogger(__name__)

analytics_bp = Blueprint('analytics', __name__)
auth_service = AuthService()

@analytics_bp.route('/dashboard', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def get_dashboard_stats():
    """GET /api/v1/analytics/dashboard"""
    try:
        user_model = User()
        project_model = Project()
        channel_model = Channel()
        chaincode_model = Chaincode()
        
        # Get basic counts
        users_result = user_model.get_users(1, 1000)  # Get all users for count
        projects_result = project_model.get_projects(1, 1000)  # Get all projects for count
        channels_result = channel_model.get_channels(1, 1000)  # Get all channels for count
        chaincodes_result = chaincode_model.get_chaincodes(1, 1000)  # Get all chaincodes for count
        
        # Calculate statistics
        total_users = users_result["total"]
        total_projects = projects_result["total"]
        total_channels = channels_result["total"]
        total_chaincodes = chaincodes_result["total"]
        
        # Mock additional statistics
        total_transactions = sum(
            channel.get("total_transactions", 0) 
            for channel in channels_result["channels"]
        )
        
        active_users = len([
            user for user in users_result["users"] 
            if user.get("status") == "Active"
        ])
        
        deployed_chaincodes = len([
            cc for cc in chaincodes_result["chaincodes"]
            if cc.get("deployment_status") == "Deployed"
        ])
        
        dashboard_stats = {
            "overview": {
                "total_users": total_users,
                "active_users": active_users,
                "total_projects": total_projects,
                "total_channels": total_channels,
                "total_chaincodes": total_chaincodes,
                "deployed_chaincodes": deployed_chaincodes,
                "total_transactions": total_transactions if total_transactions > 0 else 15432,
                "network_throughput": 25.3
            },
            "recent_activity": [
                {
                    "type": "chaincode_deployed",
                    "description": "New chaincode 'asset-transfer' deployed",
                    "timestamp": "2024-01-15T10:30:00Z",
                    "user": "Admin User"
                },
                {
                    "type": "channel_created",
                    "description": "Channel 'supply-chain' created",
                    "timestamp": "2024-01-15T09:15:00Z",
                    "user": "Project Leader"
                },
                {
                    "type": "user_joined",
                    "description": "New user 'Developer' joined",
                    "timestamp": "2024-01-15T08:45:00Z",
                    "user": "Admin User"
                },
                {
                    "type": "transaction",
                    "description": "Asset transfer transaction completed",
                    "timestamp": "2024-01-15T08:30:00Z",
                    "user": "Developer"
                }
            ],
            "performance": {
                "avg_response_time": 150,
                "success_rate": 98.5,
                "error_rate": 1.5,
                "uptime": 99.9
            }
        }
        
        return jsonify(dashboard_stats), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

# Aliases expected by frontend
@analytics_bp.route('/dashboard/stats', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def get_dashboard_stats_alias():
    return get_dashboard_stats()

@analytics_bp.route('/dashboard/user-stats', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def get_dashboard_user_stats():
    """GET /api/v1/analytics/dashboard/user-stats"""
    return get_dashboard_stats()

@analytics_bp.route('/system-performance', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def get_system_performance():
    """GET /api/v1/analytics/system-performance"""
    days = request.args.get('days', 7, type=int)
    return get_performance_metrics()


@analytics_bp.route('/metrics', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def get_network_metrics():
    """GET /api/v1/analytics/metrics"""
    try:
        # Mock network metrics data
        metrics = {
            "network_health": {
                "peers_online": 3,
                "peers_total": 3,
                "orderers_online": 1,
                "orderers_total": 1,
                "ca_online": 3,
                "ca_total": 3
            },
            "transaction_metrics": {
                "total_transactions": 15432,
                "transactions_per_second": 25.3,
                "avg_block_time": 2.1,
                "pending_transactions": 5
            },
            "chaincode_metrics": {
                "total_invocations": 8947,
                "successful_invocations": 8823,
                "failed_invocations": 124,
                "avg_execution_time": 150
            },
            "storage_metrics": {
                "ledger_size": "2.3 GB",
                "world_state_size": "456 MB",
                "private_data_size": "128 MB",
                "growth_rate": "15 MB/day"
            }
        }
        
        return jsonify(metrics), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@analytics_bp.route('/activities', methods=['GET'])
@auth_service.require_auth
def get_activities():
    """GET /api/v1/analytics/activities"""
    try:
        page = request.args.get('page', 1, type=int)
        limit = request.args.get('limit', 20, type=int)
        activity_type = request.args.get('type', '')
        
        # Mock activities data
        all_activities = []
        activity_types = ['login', 'chaincode_invoke', 'channel_create', 'user_create', 'project_create']
        
        for i in range(100):  # Generate 100 mock activities
            activity_type_selected = activity_types[i % len(activity_types)]
            timestamp = datetime.utcnow() - timedelta(hours=i)
            
            activity = {
                "id": f"activity_{i}",
                "type": activity_type_selected,
                "user": f"User {i % 5 + 1}",
                "description": f"Activity {activity_type_selected} performed",
                "timestamp": timestamp.isoformat(),
                "ip": f"192.168.1.{100 + (i % 50)}",
                "details": {
                    "resource": f"Resource {i}",
                    "action": activity_type_selected
                }
            }
            all_activities.append(activity)
        
        # Filter by type if specified
        if activity_type:
            all_activities = [a for a in all_activities if a["type"] == activity_type]
        
        # Pagination
        start = (page - 1) * limit
        end = start + limit
        activities = all_activities[start:end]
        
        return jsonify({
            "activities": activities,
            "total": len(all_activities),
            "page": page,
            "pages": (len(all_activities) + limit - 1) // limit
        }), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@analytics_bp.route('/recent-activities', methods=['GET'])
@auth_service.require_auth
def get_recent_activities_alias():
    """GET /api/v1/analytics/recent-activities - Recent activities endpoint"""
    try:
        activity_model = Activity()
        
        # Get query parameters
        limit = request.args.get('limit', 10, type=int)
        
        # Get recent activities from database
        result = activity_model.get_recent_activities(limit=limit)
        
        if result['success']:
            return jsonify({
                "success": True,
                "activities": result['activities']
            })
        else:
            return jsonify({
                "success": False,
                "message": result['message'],
                "activities": []
            }), 500
            
    except Exception as e:
        logger.error(f"Analytics recent activities error: {e}")
        return jsonify({
            "success": False,
            "message": "Failed to fetch recent activities",
            "error": str(e),
            "activities": []
        }), 500

@analytics_bp.route('/performance', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def get_performance_metrics():
    """GET /api/v1/analytics/performance"""
    try:
        # Mock performance data for the last 7 days
        performance_data = {
            "response_time": {
                "current": 150,
                "trend": [145, 152, 148, 150, 155, 149, 150],
                "labels": ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
            },
            "throughput": {
                "current": 25.3,
                "trend": [23.1, 24.5, 26.2, 25.8, 24.9, 25.1, 25.3],
                "labels": ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
            },
            "success_rate": {
                "current": 98.5,
                "trend": [98.2, 98.7, 98.1, 98.9, 98.3, 98.6, 98.5],
                "labels": ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
            },
            "error_rate": {
                "current": 1.5,
                "trend": [1.8, 1.3, 1.9, 1.1, 1.7, 1.4, 1.5],
                "labels": ["Day 1", "Day 2", "Day 3", "Day 4", "Day 5", "Day 6", "Day 7"]
            }
        }
        
        return jsonify(performance_data), 200
        
    except Exception as e:
        return jsonify({"message": str(e)}), 500

@analytics_bp.route('/reports', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def get_custom_reports():
    """GET /api/v1/analytics/reports"""
    try:
        report_type = request.args.get('type', 'summary')
        start_date = request.args.get('start_date', '')
        end_date = request.args.get('end_date', '')
        
        if report_type == 'summary':
            report = {
                "type": "summary",
                "period": f"{start_date} to {end_date}" if start_date and end_date else "Last 30 days",
                "data": {
                    "total_transactions": 15432,
                    "unique_users": 25,
                    "active_channels": 8,
                    "deployed_chaincodes": 12,
                    "avg_response_time": 150,
                    "success_rate": 98.5
                }
            }
        elif report_type == 'user_activity':
            report = {
                "type": "user_activity",
                "period": f"{start_date} to {end_date}" if start_date and end_date else "Last 30 days",
                "data": [
                    {"user": "Admin User", "logins": 45, "transactions": 123, "last_active": "2024-01-15T10:30:00Z"},
                    {"user": "Developer 1", "logins": 32, "transactions": 89, "last_active": "2024-01-15T09:15:00Z"},
                    {"user": "Project Leader", "logins": 28, "transactions": 67, "last_active": "2024-01-15T08:45:00Z"}
                ]
            }
        elif report_type == 'chaincode_usage':
            report = {
                "type": "chaincode_usage",
                "period": f"{start_date} to {end_date}" if start_date and end_date else "Last 30 days",
                "data": [
                    {"chaincode": "asset-transfer", "invocations": 1247, "success_rate": 98.2},
                    {"chaincode": "supply-chain", "invocations": 892, "success_rate": 97.8},
                    {"chaincode": "identity-mgmt", "invocations": 634, "success_rate": 99.1}
                ]
            }
        else:
            return jsonify({"message": "Invalid report type"}), 400
        
        return jsonify(report), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500

@analytics_bp.route('/user-stats', methods=['GET'])
@auth_service.require_auth
def get_user_analytics():
    """GET /api/v1/analytics/user-stats - User analytics data"""
    try:
        user_model = User()

        # Get basic user stats
        user_stats = user_model.get_user_stats()

        if not user_stats['success']:
            return jsonify({
                'success': False,
                'message': user_stats['message']
            }), 500

        # Get user growth over time (last 12 months)
        user_growth = []
        current_date = datetime.now(timezone.utc)

        for i in range(12):
            month_start = current_date.replace(day=1) - timedelta(days=30*i)
            month_name = calendar.month_name[month_start.month]

            # Mock data for now - in real implementation, query database
            growth_data = {
                'month': f"{month_name} {month_start.year}",
                'new_users': max(0, 5 - i + (i % 3)),
                'total_users': user_stats['stats']['total_users'] - i,
                'active_users': max(0, user_stats['stats']['active_users'] - i)
            }
            user_growth.insert(0, growth_data)

        return jsonify({
            'success': True,
            'data': {
                'overview': user_stats['stats'],
                'growth': user_growth,
                'role_distribution': user_stats['stats']['role_distribution']
            }
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error fetching user analytics: {str(e)}'
        }), 500

@analytics_bp.route('/dashboard/user-stats', methods=['GET'])
@auth_service.require_auth
def get_user_analytics_alias():
    return get_user_analytics()

@analytics_bp.route('/activity-stats', methods=['GET'])
@auth_service.require_auth
def get_activity_analytics():
    """GET /api/v1/analytics/activity-stats - Activity analytics data"""
    try:
        activity_model = Activity()

        # Get query parameters
        days = request.args.get('days', 30, type=int)

        # Get activity stats
        activity_stats = activity_model.get_activity_stats(days=days)

        if not activity_stats['success']:
            return jsonify({
                'success': False,
                'message': activity_stats['message']
            }), 500

        # Process data for charts
        stats = activity_stats['stats']

        # Activity trends (last 7 days)
        activity_trends = []
        current_date = datetime.now(timezone.utc)

        for i in range(7):
            date = current_date - timedelta(days=i)
            date_str = date.strftime('%Y-%m-%d')

            # Find matching daily activity or use 0
            daily_count = 0
            for daily_stat in stats.get('daily_activities', []):
                if daily_stat['date'] == date_str:
                    daily_count = daily_stat['count']
                    break

            activity_trends.insert(0, {
                'date': date.strftime('%m/%d'),
                'activities': daily_count,
                'day': date.strftime('%A')[:3]
            })

        # Activity types distribution
        activity_types = stats.get('activity_types', [])

        # Most active hours (mock data)
        hourly_activity = []
        for hour in range(24):
            activity_count = max(0, 10 - abs(hour - 14)) if 8 <= hour <= 18 else max(0, 3 - abs(hour - 14))
            hourly_activity.append({
                'hour': f"{hour:02d}:00",
                'activities': activity_count
            })

        return jsonify({
            'success': True,
            'data': {
                'overview': {
                    'total_activities': stats['total_activities'],
                    'period_days': stats['period_days'],
                    'avg_daily': stats['total_activities'] // max(1, stats['period_days'])
                },
                'trends': activity_trends,
                'types': activity_types,
                'hourly': hourly_activity,
                'top_users': stats.get('most_active_users', [])
            }
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error fetching activity analytics: {str(e)}'
        }), 500

# New standardized analytics endpoints (mirroring former /dashboard/analytics/*)
@analytics_bp.route('/user-activity', methods=['GET'])
@auth_service.require_auth
def analytics_user_activity():
    """GET /api/v1/analytics/user-activity - User activity over time"""
    try:
        from config.database import Database
        activities_collection = Database.get_collection('activities')

        if activities_collection is None:
            return jsonify({
                "daily_activity": [
                    {"date": "2025-07-24", "logins": 12, "actions": 45},
                    {"date": "2025-07-25", "logins": 15, "actions": 52},
                    {"date": "2025-07-26", "logins": 18, "actions": 38},
                    {"date": "2025-07-27", "logins": 14, "actions": 41},
                    {"date": "2025-07-28", "logins": 16, "actions": 48},
                    {"date": "2025-07-29", "logins": 20, "actions": 55},
                    {"date": "2025-07-30", "logins": 22, "actions": 62}
                ]
            })

        from datetime import datetime, timedelta
        seven_days_ago = datetime.utcnow() - timedelta(days=7)

        pipeline = [
            {"$match": {"timestamp": {"$gte": seven_days_ago}}},
            {"$group": {
                "_id": {
                    "date": {"$dateToString": {"format": "%Y-%m-%d", "date": "$timestamp"}},
                    "action_type": {"$substr": ["$action", 0, {"$indexOfCP": ["$action", "_"]}]}
                },
                "count": {"$sum": 1}
            }},
            {"$group": {
                "_id": "$_id.date",
                "logins": {"$sum": {"$cond": [{"$eq": ["$_id.action_type", "user"]}, "$count", 0]}},
                "actions": {"$sum": "$count"}
            }},
            {"$sort": {"_id": 1}}
        ]

        results = list(activities_collection.aggregate(pipeline))
        daily_activity = [{
            "date": r["_id"],
            "logins": r.get("logins", 0),
            "actions": r.get("actions", 0)
        } for r in results]

        return jsonify({"daily_activity": daily_activity})
    except Exception as e:
        return jsonify({"daily_activity": [], "error": str(e)})

@analytics_bp.route('/system-performance', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def analytics_system_performance():
    """GET /api/v1/analytics/system-performance - System performance metrics"""
    try:
        import random
        from datetime import datetime, timedelta
        performance_data = []
        base_time = datetime.utcnow() - timedelta(hours=24)
        for i in range(24):
            timestamp = base_time + timedelta(hours=i)
            performance_data.append({
                "timestamp": timestamp.isoformat(),
                "cpu_usage": round(random.uniform(20, 80), 1),
                "memory_usage": round(random.uniform(30, 70), 1),
                "network_io": round(random.uniform(10, 50), 1),
                "response_time": round(random.uniform(50, 200), 0)
            })
        return jsonify({
            "performance_data": performance_data,
            "current_metrics": {
                "cpu_usage": round(random.uniform(25, 45), 1),
                "memory_usage": round(random.uniform(35, 55), 1),
                "network_io": round(random.uniform(15, 35), 1),
                "response_time": round(random.uniform(80, 120), 0),
                "uptime": "99.9%",
                "active_connections": random.randint(15, 35)
            }
        })
    except Exception as e:
        return jsonify({"performance_data": [], "current_metrics": {}, "error": str(e)})

@analytics_bp.route('/channel-metrics', methods=['GET'])
@auth_service.require_permission('can_view_analytics')
def analytics_channel_metrics():
    """GET /api/v1/analytics/channel-metrics - Channel usage and performance"""
    try:
        channel_model = Channel()
        channels_result = channel_model.get_channels(1, 1000)
        channels = channels_result.get('channels', [])
        channel_metrics = []
        for channel in channels:
            channel_metrics.append({
                "name": channel.get('name', 'Unknown'),
                "transaction_count": channel.get('transaction_count', 0),
                "block_height": channel.get('block_height', 0),
                "organizations": len(channel.get('organizations', [])),
                "peers": len(channel.get('peers', [])),
                "status": channel.get('status', 'Unknown'),
                "last_activity": channel.get('updated_at', datetime.utcnow().isoformat())
            })
        channel_metrics.sort(key=lambda x: x['transaction_count'], reverse=True)
        return jsonify({
            "channel_metrics": channel_metrics,
            "summary": {
                "total_channels": len(channels),
                "active_channels": len([c for c in channels if c.get('status') == 'Active']),
                "total_transactions": sum([c.get('transaction_count', 0) for c in channels]),
                "avg_block_height": round(sum([c.get('block_height', 0) for c in channels]) / len(channels), 0) if channels else 0
            }
        })
    except Exception as e:
        return jsonify({"channel_metrics": [], "summary": {}, "error": str(e)})

@analytics_bp.route('/system-performance-detailed', methods=['GET'])
def get_system_performance_detailed():
    """GET /api/v1/analytics/system-performance-detailed - System performance analytics"""
    try:
        import psutil

        # Get current system metrics
        cpu_percent = psutil.cpu_percent(interval=1)
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage('/')

        # Generate performance history (last 24 hours)
        performance_history = []
        current_time = datetime.now(timezone.utc)

        for i in range(24):
            hour_time = current_time - timedelta(hours=i)

            # Mock historical data with some variation
            import random
            performance_history.insert(0, {
                'timestamp': hour_time.strftime('%H:%M'),
                'cpu': max(0, min(100, cpu_percent + random.randint(-20, 20))),
                'memory': max(0, min(100, memory.percent + random.randint(-15, 15))),
                'disk': max(0, min(100, disk.percent + random.randint(-5, 5))),
                'response_time': max(50, 200 + random.randint(-50, 100))
            })

        # API response times (mock data)
        api_performance = [
            {'endpoint': '/api/v1/dashboard/stats', 'avg_response': 120, 'requests': 1250},
            {'endpoint': '/api/v1/dashboard/activities', 'avg_response': 85, 'requests': 890},
            {'endpoint': '/api/v1/users', 'avg_response': 95, 'requests': 650},
            {'endpoint': '/api/v1/projects', 'avg_response': 110, 'requests': 420},
            {'endpoint': '/api/v1/channels', 'avg_response': 75, 'requests': 380}
        ]

        return jsonify({
            'success': True,
            'data': {
                'current': {
                    'cpu': cpu_percent,
                    'memory': memory.percent,
                    'disk': disk.percent,
                    'uptime': '5d 12h 30m'  # Mock uptime
                },
                'history': performance_history,
                'api_performance': api_performance,
                'alerts': [
                    {
                        'type': 'info',
                        'message': 'System performance is optimal',
                        'timestamp': current_time.isoformat()
                    }
                ] if cpu_percent < 80 and memory.percent < 80 else [
                    {
                        'type': 'warning',
                        'message': 'High resource usage detected',
                        'timestamp': current_time.isoformat()
                    }
                ]
            }
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error fetching system performance: {str(e)}'
        }), 500

@analytics_bp.route('/dashboard-summary', methods=['GET'])
def get_dashboard_summary():
    """GET /api/v1/analytics/dashboard-summary - Summary for analytics dashboard"""
    try:
        user_model = User()
        activity_model = Activity()

        # Get user stats
        user_stats = user_model.get_user_stats()

        # Get activity stats for last 7 days
        activity_stats = activity_model.get_activity_stats(days=7)

        # Calculate key metrics
        summary = {
            'total_users': user_stats['stats']['total_users'] if user_stats['success'] else 0,
            'active_users': user_stats['stats']['active_users'] if user_stats['success'] else 0,
            'total_activities': activity_stats['stats']['total_activities'] if activity_stats['success'] else 0,
            'avg_daily_activities': 0,
            'growth_rate': 12.5,  # Mock growth rate
            'engagement_rate': 78.3,  # Mock engagement rate
            'top_activity_type': 'login',
            'peak_hour': '14:00'
        }

        if activity_stats['success'] and activity_stats['stats']['period_days'] > 0:
            summary['avg_daily_activities'] = activity_stats['stats']['total_activities'] // activity_stats['stats']['period_days']

        return jsonify({
            'success': True,
            'data': summary
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'Error fetching dashboard summary: {str(e)}'
        }), 500
