#!/bin/bash

# Backend Server Startup Script
echo "🚀 Starting IBN Backend Server..."
echo "=================================="

# Change to backend directory
cd "$(dirname "$0")"

# Check if Python is installed
if ! command -v python3 &> /dev/null; then
    echo "❌ Python 3 is not installed. Please install Python 3.8 or higher."
    exit 1
fi

# Check Python version
PYTHON_VERSION=$(python3 -c 'import sys; print(".".join(map(str, sys.version_info[:2])))')
echo "✅ Python version: $PYTHON_VERSION"

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
echo "🔧 Activating virtual environment..."
source venv/bin/activate || . venv/Scripts/activate 2>/dev/null

# Install/update dependencies
echo "📚 Installing dependencies..."
pip install -r requirements.txt

# Check if MongoDB is running (optional)
if command -v mongod &> /dev/null; then
    if pgrep -x "mongod" > /dev/null; then
        echo "✅ MongoDB is running"
    else
        echo "⚠️  MongoDB is not running. The app will use in-memory storage."
    fi
fi

# Export environment variables
export FLASK_ENV=development
export FLASK_DEBUG=True
export PORT=5001
export QUICK_START=1

# Start the server
echo ""
echo "✅ Starting server on http://localhost:$PORT"
echo "✅ API available at http://localhost:$PORT/api/v1/"
echo "✅ Health check at http://localhost:$PORT/health"
echo ""
echo "Press CTRL+C to stop the server"
echo ""

# Run the Python start script
python3 start_server.py