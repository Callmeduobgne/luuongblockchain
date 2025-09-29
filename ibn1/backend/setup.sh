#!/bin/bash

echo "🔧 IBN Backend Setup"

if [ ! -f "requirements.txt" ]; then
    echo "❌ Please run from backend directory"
    exit 1
fi

echo "📦 Installing dependencies..."
if command -v python3 &> /dev/null; then
    PYTHON_CMD=python3
elif command -v python &> /dev/null; then
    PYTHON_CMD=python
else
    echo "❌ Python not found"
    exit 1
fi

echo "Using: $($PYTHON_CMD --version)"

if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    $PYTHON_CMD -m venv venv
fi

echo "Activating venv and installing..."
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

echo "✅ Setup complete!"
echo "To start: source venv/bin/activate && python app.py"
