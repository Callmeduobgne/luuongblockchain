#!/bin/bash

# IBN Blockchain Network - Development Startup Script
# This script starts both backend and frontend servers

echo "🚀 Starting IBN Blockchain Network Development Environment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to check if port is in use
check_port() {
    local port=$1
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null ; then
        echo -e "${RED}❌ Port $port is already in use${NC}"
        return 1
    else
        echo -e "${GREEN}✅ Port $port is available${NC}"
        return 0
    fi
}

# Function to wait for service to be ready
wait_for_service() {
    local url=$1
    local service_name=$2
    local max_attempts=30
    local attempt=1
    
    echo -e "${YELLOW}⏳ Waiting for $service_name to be ready...${NC}"
    
    while [ $attempt -le $max_attempts ]; do
        if curl -s "$url" > /dev/null 2>&1; then
            echo -e "${GREEN}✅ $service_name is ready!${NC}"
            return 0
        fi
        
        echo -e "${YELLOW}   Attempt $attempt/$max_attempts - $service_name not ready yet${NC}"
        sleep 2
        attempt=$((attempt + 1))
    done
    
    echo -e "${RED}❌ $service_name failed to start after $max_attempts attempts${NC}"
    return 1
}

# Helper: ensure we are at project root
ensure_project_root() {
    if [ ! -d "ibn1" ]; then
        echo -e "${RED}❌ Please run this script from the project root directory${NC}"
        exit 1
    fi
}

# Docker mode
run_docker_mode() {
    ensure_project_root

    subcmd="$1" # up|down|logs|restart|status
    if [ -z "$subcmd" ]; then
        subcmd="up"
    fi

    case "$subcmd" in
        up)
            echo -e "${BLUE}🛠  Building and starting Docker services (backend, frontend)...${NC}"
            docker-compose up -d --build backend || { echo -e "${RED}❌ Failed to start backend${NC}"; exit 1; }
            # Wait for backend health
            wait_for_service "http://localhost:5001/api/v1/health" "Backend API"

            docker-compose up -d --build frontend || { echo -e "${RED}❌ Failed to start frontend${NC}"; exit 1; }
            echo -e "${GREEN}✅ Docker services are up${NC}"
            ;;
        down)
            echo -e "${YELLOW}🛑 Stopping Docker services...${NC}"
            docker-compose down
            ;;
        logs)
            echo -e "${BLUE}📜 Backend logs (last 200 lines)${NC}"
            docker logs --tail=200 ibn-backend 2>/dev/null || true
            echo -e "${BLUE}📜 Frontend logs (last 200 lines)${NC}"
            docker logs --tail=200 ibn-frontend 2>/dev/null || true
            ;;
        restart)
            echo -e "${YELLOW}🔄 Restarting Docker services...${NC}"
            docker-compose down && docker-compose up -d --build
            ;;
        status)
            echo -e "${BLUE}📊 Docker services status${NC}"
            docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}'
            ;;
        *)
            echo -e "${YELLOW}ℹ️ Unknown docker subcommand: $subcmd. Use: up|down|logs|restart|status${NC}"
            exit 1
            ;;
    esac

    echo -e "${BLUE}📍 Endpoints:${NC}"
    echo -e "   Backend API:  ${GREEN}http://localhost:5001${NC}"
    echo -e "   Health Check: ${GREEN}http://localhost:5001/api/v1/health${NC}"
    echo -e "   Frontend:     ${GREEN}http://localhost:3001${NC}"
    exit 0
}

# Parse flags
if [ "$1" = "--docker" ]; then
    shift
    run_docker_mode "$@"
fi

# Check if we're in the right directory (local dev mode)
ensure_project_root

# Check ports
echo -e "${BLUE}🔍 Checking ports...${NC}"
check_port 5001 || exit 1
check_port 3001 || exit 1

# Start Backend
echo -e "${BLUE}🔧 Starting Backend Server...${NC}"
cd ibn1/backend

# Activate virtual environment if it exists
if [ -d "venv" ]; then
    echo -e "${YELLOW}📦 Activating virtual environment...${NC}"
    source venv/bin/activate
fi

# Install dependencies if needed
if [ ! -d "venv" ] || [ ! -f "venv/pyvenv.cfg" ]; then
    echo -e "${YELLOW}📦 Creating virtual environment...${NC}"
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
fi

# Start backend in background
echo -e "${GREEN}🚀 Starting backend on port 5001...${NC}"
python3 app.py &
BACKEND_PID=$!

# Go back to root
cd ../..

# Start Frontend
echo -e "${BLUE}🎨 Starting Frontend Server...${NC}"
cd ibn1/frontend

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Installing frontend dependencies...${NC}"
    npm install
fi

# Start frontend in background
echo -e "${GREEN}🚀 Starting frontend on port 3001...${NC}"
npm run dev:server &
FRONTEND_PID=$!

# Go back to root
cd ../..

# Wait for services to be ready
wait_for_service "http://localhost:5001/api/v1/health" "Backend API"
wait_for_service "http://localhost:3001" "Frontend"

# Display status
echo -e "${GREEN}🎉 IBN Blockchain Network is running!${NC}"
echo -e "${BLUE}📊 Services Status:${NC}"
echo -e "   Backend API:  ${GREEN}http://localhost:5001${NC}"
echo -e "   Frontend:     ${GREEN}http://localhost:3001${NC}"
echo -e "   Health Check: ${GREEN}http://localhost:5001/api/v1/health${NC}"
echo ""
echo -e "${YELLOW}💡 Press Ctrl+C to stop all services${NC}"

# Function to cleanup on exit
cleanup() {
    echo -e "\n${YELLOW}🛑 Stopping services...${NC}"
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    echo -e "${GREEN}✅ All services stopped${NC}"
    exit 0
}

# Set trap to cleanup on script exit
trap cleanup SIGINT SIGTERM

# Wait for user interrupt
wait

