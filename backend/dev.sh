#!/bin/bash

# IBN Backend Development Script
# Fast startup for development

echo "🚀 Starting IBN Backend (Development Mode)"

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "❌ Virtual environment not found. Please run: python -m venv venv"
    exit 1
fi

# Activate virtual environment
source venv/bin/activate

# Set environment variables for fast startup
export FLASK_ENV=development
export FLASK_DEBUG=1
export SKIP_FABRIC_INIT=1
export SKIP_DB_INDEXES=1
export QUICK_START=1

# Kill any existing process on port 5003
echo "🔄 Checking for existing processes on port 5003..."
lsof -ti:5003 | xargs kill -9 2>/dev/null || true

# Start the backend
echo "⚡ Starting backend with optimizations..."
python quick_start.py
