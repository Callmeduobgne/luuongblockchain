#!/bin/bash

# IBN Backend Management Script
# Unified script để quản lý tất cả chế độ chạy

echo "🚀 IBN Backend Management"
echo "========================"

show_help() {
    echo "Usage: ./ibn.sh [command]"
    echo ""
    echo "Commands:"
    echo "  dev      - Start development mode (quick, port 5003)"
    echo "  wsl      - Start WSL development mode (full setup, port 5001)"  
    echo "  prod     - Start production mode (full features, port 5002)"
    echo "  admin    - Create admin user"
    echo "  test     - Start test server (mock APIs)"
    echo "  deps     - Install dependencies"
    echo "  clean    - Clean Python cache"
    echo "  status   - Show running processes"
    echo "  stop     - Stop all backend processes"
    echo "  help     - Show this help"
    echo ""
}

case "$1" in
    "dev")
        echo "🔧 Starting development mode..."
        ./dev.sh
        ;;
    "wsl")
        echo "🐧 Starting WSL development mode..."
        ./wsl-dev.sh
        ;;
    "prod")
        echo "🏭 Starting production mode..."
        ./prod.sh
        ;;
    "admin")
        echo "👤 Creating admin user..."
        python create_admin.py
        ;;
    "test")
        echo "🧪 Starting test server..."
        python simple_dashboard_server.py
        ;;
    "deps")
        echo "📦 Installing dependencies..."
        source venv/bin/activate 2>/dev/null || source venv/Scripts/activate
        pip install -r requirements.txt
        ;;
    "clean")
        echo "🧹 Cleaning Python cache..."
        find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null || true
        find . -name "*.pyc" -delete 2>/dev/null || true
        echo "✅ Cache cleaned"
        ;;
    "status")
        echo "📊 Backend processes status:"
        lsof -i :5001,5002,5003 2>/dev/null || echo "No backend processes running"
        ;;
    "stop")
        echo "🛑 Stopping backend processes..."
        lsof -ti:5001,5002,5003 | xargs kill -9 2>/dev/null || true
        echo "✅ Processes stopped"
        ;;
    "help"|"")
        show_help
        ;;
    *)
        echo "❌ Unknown command: $1"
        show_help
        exit 1
        ;;
esac
