#!/usr/bin/env python3
"""
Quick Start Script for IBN Backend
Optimized for faster development startup
"""

import os
import sys
import time
from pathlib import Path

# Add current directory to Python path
sys.path.insert(0, str(Path(__file__).parent))

def quick_start():
    """Start backend with optimizations for development"""
    start_time = time.time()
    
    print("🚀 Starting IBN Backend (Quick Mode)...")
    
    # Set environment variables for faster startup
    os.environ['FLASK_ENV'] = 'development'
    os.environ['FLASK_DEBUG'] = '1'
    os.environ['PYTHONPATH'] = str(Path(__file__).parent)
    
    # Skip heavy imports in development
    os.environ['SKIP_FABRIC_INIT'] = '1'  # Skip Fabric initialization
    os.environ['SKIP_DB_INDEXES'] = '1'   # Skip database index creation
    os.environ['QUICK_START'] = '1'       # Enable quick start mode
    
    try:
        # Import and start app
        from app import create_app
        app = create_app('development')

        startup_time = time.time() - start_time
        print(f"✅ Backend started in {startup_time:.2f}s")
        print("🌐 Running on http://localhost:5001")
        print("📊 Health check: http://localhost:5001/health")
        print("🔄 Auto-reload enabled for development")

        # Start with optimized settings
        app.run(
            host='0.0.0.0',
            port=5001,
            debug=True,
            use_reloader=True,
            use_debugger=True,
            threaded=True
        )

    except Exception as e:
        print(f"❌ Failed to start backend: {e}")
        sys.exit(1)

if __name__ == '__main__':
    quick_start()
