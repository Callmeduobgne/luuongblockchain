#!/bin/bash

# 🛠️ Service Management Script for Ibn Blockchain
# ===============================================

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
print_success() { echo -e "${GREEN}✅ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }

# Function to check and kill processes on port
kill_port() {
    local port=$1
    local service_name=$2
    
    print_info "Checking port $port for $service_name..."
    
    # Find PID using port
    local pid=$(lsof -t -i:$port 2>/dev/null)
    
    if [ -n "$pid" ]; then
        print_warning "Found process $pid using port $port"
        kill -TERM $pid 2>/dev/null
        sleep 3
        
        # Check if still running, force kill
        if kill -0 $pid 2>/dev/null; then
            print_warning "Force killing process $pid"
            kill -9 $pid 2>/dev/null
        fi
        
        print_success "Port $port cleared"
    else
        print_info "Port $port is free"
    fi
}

# Function to start backend
start_backend() {
    print_info "Starting Backend..."
    cd ~/ibn-blockchain/backend
    
    # Activate virtual environment
    source venv/bin/activate
    
    # Start backend in background
    nohup python3 app.py > backend.log 2>&1 &
    local backend_pid=$!
    
    sleep 3
    
    # Check if backend started successfully
    if kill -0 $backend_pid 2>/dev/null; then
        print_success "Backend started successfully (PID: $backend_pid)"
        echo $backend_pid > backend.pid
    else
        print_error "Backend failed to start"
        return 1
    fi
}

# Function to start frontend
start_frontend() {
    print_info "Starting Frontend..."
    cd ~/ibn-blockchain/frontend
    
    # Start frontend in background
    nohup npm run dev:server > frontend.log 2>&1 &
    local frontend_pid=$!
    
    sleep 5
    
    # Check if frontend started successfully
    if kill -0 $frontend_pid 2>/dev/null; then
        print_success "Frontend started successfully (PID: $frontend_pid)"
        echo $frontend_pid > frontend.pid
    else
        print_error "Frontend failed to start"
        return 1
    fi
}

# Function to stop services
stop_services() {
    print_info "Stopping all services..."
    
    # Stop backend
    pkill -f "python3 app.py" || true
    kill_port 5001 "Backend"
    
    # Stop frontend
    pkill -f "next.*dev" || true
    pkill -f "node.*next" || true
    kill_port 3001 "Frontend"
    
    print_success "All services stopped"
}

# Function to restart services
restart_services() {
    print_info "Restarting all services..."
    
    stop_services
    sleep 2
    
    start_backend
    start_frontend
    
    print_success "All services restarted!"
    print_info "🌐 Frontend: http://192.168.1.130:3001"
    print_info "🔧 Backend: http://192.168.1.130:5001"
}

# Function to show status
show_status() {
    print_info "Service Status:"
    
    # Check backend
    if pgrep -f "python3 app.py" > /dev/null; then
        print_success "Backend: Running"
    else
        print_error "Backend: Not Running"
    fi
    
    # Check frontend
    if pgrep -f "next.*dev" > /dev/null; then
        print_success "Frontend: Running"
    else
        print_error "Frontend: Not Running"
    fi
    
    # Check ports
    print_info "Port Status:"
    netstat -tlnp | grep -E ":3001|:5001" || print_warning "No services listening on expected ports"
}

# Main command handling
case "$1" in
    "start")
        start_backend
        start_frontend
        ;;
    "stop")
        stop_services
        ;;
    "restart")
        restart_services
        ;;
    "status")
        show_status
        ;;
    "backend")
        kill_port 5001 "Backend"
        start_backend
        ;;
    "frontend")
        kill_port 3001 "Frontend"
        start_frontend
        ;;
    *)
        echo "Usage: $0 {start|stop|restart|status|backend|frontend}"
        echo ""
        echo "Commands:"
        echo "  start    - Start both backend and frontend"
        echo "  stop     - Stop all services"
        echo "  restart  - Restart all services"
        echo "  status   - Show service status"
        echo "  backend  - Restart only backend"
        echo "  frontend - Restart only frontend"
        exit 1
        ;;
esac
