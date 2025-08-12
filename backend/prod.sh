#!/bin/bash

# IBN Backend Production Script
# Full initialization for production

echo "🏭 Starting IBN Backend (Production Mode)"

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo "❌ Virtual environment not found. Please run: python -m venv venv"
    exit 1
fi

# Activate virtual environment
source venv/bin/activate

# Set environment variables for production
export FLASK_ENV=production
export FLASK_DEBUG=0
unset SKIP_FABRIC_INIT
unset SKIP_DB_INDEXES
unset QUICK_START

# Kill any existing process on port 5002
echo "🔄 Checking for existing processes on port 5002..."
lsof -ti:5002 | xargs kill -9 2>/dev/null || true

# Start the backend with full initialization
echo "🏭 Starting backend with full initialization..."
python app.py
