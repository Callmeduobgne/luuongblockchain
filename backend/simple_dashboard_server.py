#!/usr/bin/env python3
"""
Simple Dashboard API Server for Testing
Run this to test dashboard APIs without full backend setup
"""

from flask import Flask, jsonify
from flask_cors import CORS
from datetime import datetime
import random

app = Flask(__name__)
CORS(app)  # Enable CORS for frontend

@app.route('/api/v1/dashboard/stats', methods=['GET'])
def get_dashboard_stats():
    """Dashboard statistics endpoint"""
    stats = {
        "totalUsers": random.randint(20, 30),
        "activeUsers": random.randint(15, 25),
        "userTrend": "+5%",
        "totalChannels": random.randint(6, 10),
        "activeChannels": random.randint(4, 8),
        "channelTrend": "+2",
        "deployedChaincodes": random.randint(10, 15),
        "totalChaincodes": random.randint(12, 18),
        "chaincodeTrend": "+3",
        "totalTransactions": f"{random.randint(1000, 2000) / 1000:.1f}K",
        "transactionsPerHour": f"{random.randint(40, 60)}.{random.randint(0, 9)}K",
        "transactionTrend": "+18%",
        "networkUptime": "99.9%",
        "lastUpdated": datetime.utcnow().isoformat()
    }
    return jsonify(stats)

@app.route('/api/v1/dashboard/system/health', methods=['GET'])
def get_system_health():
    """System health monitoring endpoint"""
    health = {
        "fabricNetwork": {
            "status": "healthy",
            "uptime": f"{random.randint(20, 30)}h {random.randint(10, 59)}m",
            "peers": 3
        },
        "database": {
            "status": "healthy",
            "connections": random.randint(10, 15),
            "responseTime": f"{random.randint(30, 60)}ms"
        },
        "apiServer": {
            "status": "healthy",
            "requests": random.randint(1000, 1500),
            "errors": random.randint(0, 5)
        },
        "systemMetrics": {
            "cpu_usage": round(random.uniform(20, 50), 1),
            "memory_usage": round(random.uniform(30, 60), 1),
            "disk_usage": round(random.uniform(50, 80), 1),
            "available_memory": round(random.uniform(3, 6), 2)
        },
        "lastUpdated": datetime.utcnow().isoformat()
    }
    return jsonify(health)

@app.route('/api/v1/dashboard/network/metrics', methods=['GET'])
def get_network_metrics():
    """Network performance metrics endpoint"""
    metrics = {
        "totalTransactions": random.randint(15000, 20000),
        "blocksGenerated": random.randint(1200, 1500),
        "averageBlockTime": f"{random.uniform(2.0, 3.0):.1f}s",
        "networkThroughput": f"{random.uniform(40, 60):.1f} TPS",
        "activeChannels": random.randint(5, 8),
        "totalChannels": random.randint(7, 10),
        "networkHealth": f"{random.uniform(98, 99.9):.1f}%",
        "lastUpdated": datetime.utcnow().isoformat()
    }
    return jsonify(metrics)

@app.route('/api/v1/dashboard/activity/recent', methods=['GET'])
def get_recent_activity():
    """Recent activity feed endpoint"""
    activities = [
        {
            "type": "chaincode_deploy",
            "user": "Admin",
            "message": f"Deployed asset-transfer v1.{random.randint(1, 5)}",
            "time": f"{random.randint(1, 5)} min ago",
            "status": "success"
        },
        {
            "type": "user_login",
            "user": f"Developer{random.randint(1, 3)}",
            "message": "Logged into system",
            "time": f"{random.randint(5, 15)} min ago",
            "status": "info"
        },
        {
            "type": "channel_create",
            "user": f"Leader{random.randint(1, 2)}",
            "message": f"Created {random.choice(['supply-chain', 'finance', 'logistics'])}-channel",
            "time": f"{random.randint(10, 30)} min ago",
            "status": "success"
        },
        {
            "type": "transaction",
            "user": "System",
            "message": f"Processed {random.randint(1000, 2000):,} transactions",
            "time": f"{random.randint(15, 45)} min ago",
            "status": "info"
        },
        {
            "type": "error" if random.random() < 0.3 else "info",
            "user": "System",
            "message": random.choice([
                "Network latency spike detected",
                "Database connection restored",
                "Backup completed successfully",
                "System maintenance scheduled"
            ]),
            "time": f"{random.randint(20, 60)} min ago",
            "status": "warning" if random.random() < 0.3 else "info"
        }
    ]
    
    # Limit results if requested
    from flask import request
    limit = request.args.get('limit', 5, type=int)
    return jsonify(activities[:limit])

@app.route('/health', methods=['GET'])
def health_check():
    """Simple health check endpoint"""
    return jsonify({
        "status": "healthy",
        "service": "Dashboard API Server",
        "timestamp": datetime.utcnow().isoformat()
    })

@app.route('/', methods=['GET'])
def root():
    """Root endpoint with API information"""
    return jsonify({
        "service": "IBN Network Dashboard API",
        "version": "1.0.0",
        "endpoints": [
            "/api/v1/dashboard/stats",
            "/api/v1/dashboard/system/health",
            "/api/v1/dashboard/network/metrics",
            "/api/v1/dashboard/activity/recent",
            "/health"
        ],
        "timestamp": datetime.utcnow().isoformat()
    })

if __name__ == '__main__':
    print("🚀 Starting Simple Dashboard API Server...")
    print("📡 Server will run on http://localhost:5001")
    print("🔗 Available endpoints:")
    print("   - GET /api/v1/dashboard/stats")
    print("   - GET /api/v1/dashboard/system/health")
    print("   - GET /api/v1/dashboard/network/metrics")
    print("   - GET /api/v1/dashboard/activity/recent")
    print("   - GET /health")
    print("\n✨ Ready to serve dashboard data!")
    
    app.run(debug=True, host='0.0.0.0', port=5001)
