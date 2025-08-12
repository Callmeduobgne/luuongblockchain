#!/usr/bin/env python3
"""
Backend Server Startup Script
Handles environment setup and server initialization
"""

import os
import sys
import subprocess
from pathlib import Path

def check_dependencies():
    """Check if all required dependencies are installed"""
    try:
        import flask
        import flask_cors
        import flask_jwt_extended
        import pymongo
        import dotenv
        print("✅ All dependencies are installed")
        return True
    except ImportError as e:
        print(f"❌ Missing dependency: {e}")
        print("Installing dependencies...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", "requirements.txt"])
        return False

def setup_environment():
    """Setup environment variables"""
    # Create .env.local if it doesn't exist
    env_local_path = Path(".env.local")
    if not env_local_path.exists():
        print("Creating .env.local with default configuration...")
        default_config = """# Local development configuration
FLASK_ENV=development
FLASK_DEBUG=True
PORT=5001
MONGODB_URI=mongodb://localhost:27017/ibn
JWT_SECRET_KEY=your-secret-key-change-in-production
QUICK_START=0
SKIP_DB_INDEXES=0
"""
        env_local_path.write_text(default_config)
        print("✅ Created .env.local")

def start_server():
    """Start the Flask server"""
    print("\n🚀 Starting IBN Backend Server...")
    print("=" * 50)
    
    # Check and install dependencies
    check_dependencies()
    
    # Setup environment
    setup_environment()
    
    # Set environment variables
    os.environ['FLASK_ENV'] = 'development'
    os.environ['FLASK_DEBUG'] = 'True'
    
    # Start the server
    try:
        from app import create_app
        app = create_app()
    port = int(os.getenv('PORT', 5001))  # Default to 5001 for dev
        
    print(f"\n✅ Server starting on http://localhost:{port}")
    print(f"✅ API endpoints available at http://localhost:{port}/api/v1/")
    print(f"✅ Health check at http://localhost:{port}/health")
    print("\nPress CTRL+C to stop the server\n")
        
    app.run(debug=True, host='0.0.0.0', port=port, use_reloader=True)
        
    except Exception as e:
        print(f"\n❌ Failed to start server: {e}")
        sys.exit(1)

if __name__ == '__main__':
    start_server()