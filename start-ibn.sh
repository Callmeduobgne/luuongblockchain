#!/bin/bash

# IBN Blockchain Network Startup Script
# Khởi động toàn bộ hệ thống IBN với backend và frontend

echo "🚀 Starting IBN Blockchain Network..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[IBN]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    print_error "Docker is not running. Please start Docker first."
    exit 1
fi

print_status "Docker is running ✓"

# Step 1: Start Hyperledger Fabric Network
print_status "Starting Hyperledger Fabric Network..."
cd fabric-ibn-network/deployment-package

# Check if network is already running
if docker ps | grep -q "peer0.ibn.ictu.edu.vn"; then
    print_warning "Fabric network is already running"
else
    # Start the network
    ./ibn-network.sh start
    if [ $? -eq 0 ]; then
        print_success "Hyperledger Fabric network started"

        # Wait for network to be fully ready
        print_status "Waiting for network to be fully ready..."
        sleep 15

        # Verify network is healthy
        if docker ps | grep -q "peer0.ibn.ictu.edu.vn" && docker ps | grep -q "orderer.ictu.edu.vn"; then
            print_success "Fabric network is healthy and ready"
        else
            print_error "Fabric network containers are not running properly"
            exit 1
        fi
    else
        print_error "Failed to start Hyperledger Fabric network"
        exit 1
    fi
fi

cd ../..

# Step 2: Start Backend Services
print_status "Starting Backend Services..."
cd backend

# Check if MongoDB is running
if docker ps | grep -q "mongodb"; then
    print_warning "MongoDB is already running"
else
    # Start MongoDB and backend
    docker-compose up -d
    if [ $? -eq 0 ]; then
        print_success "Backend services started"
        
        # Wait for backend to be ready
        print_status "Waiting for backend to be ready..."
        sleep 10
        
        # Check backend health
        for i in {1..30}; do
            if curl -s http://localhost:5000/health > /dev/null; then
                print_success "Backend is ready and healthy"

                # Test Fabric integration
                print_status "Testing Fabric integration..."
                fabric_health=$(curl -s http://localhost:5000/api/v1/fabric/health)
                if echo "$fabric_health" | grep -q "overall_status"; then
                    fabric_status=$(echo "$fabric_health" | grep -o '"overall_status":"[^"]*"' | cut -d'"' -f4)
                    if [ "$fabric_status" = "healthy" ]; then
                        print_success "Fabric integration is healthy"
                    else
                        print_warning "Fabric integration is $fabric_status (using fallback mode)"
                    fi
                else
                    print_warning "Fabric health check unavailable"
                fi
                break
            fi
            if [ $i -eq 30 ]; then
                print_error "Backend failed to start properly"
                exit 1
            fi
            sleep 2
        done
    else
        print_error "Failed to start backend services"
        exit 1
    fi
fi

cd ..

# Step 3: Start Frontend
print_status "Starting Frontend..."
cd frontend

# Check if frontend is already running
if lsof -i :3000 > /dev/null 2>&1; then
    print_warning "Frontend is already running on port 3000"
else
    # Install dependencies if needed
    if [ ! -d "node_modules" ]; then
        print_status "Installing frontend dependencies..."
        npm install
    fi
    
    # Start frontend in background
    print_status "Starting Next.js frontend..."
    npm run dev > /dev/null 2>&1 &
    FRONTEND_PID=$!
    
    # Wait for frontend to be ready
    print_status "Waiting for frontend to be ready..."
    for i in {1..30}; do
        if curl -s http://localhost:3000 > /dev/null; then
            print_success "Frontend is ready"
            break
        fi
        if [ $i -eq 30 ]; then
            print_error "Frontend failed to start"
            kill $FRONTEND_PID 2>/dev/null
            exit 1
        fi
        sleep 2
    done
fi

cd ..

# Step 4: Display status and URLs
echo ""
echo "🎉 IBN Blockchain Network is now running!"
echo ""
echo "📊 Service Status:"
echo "  • Hyperledger Fabric Network: ✓ Running"
echo "  • Backend API Server: ✓ Running"
echo "  • Frontend Web App: ✓ Running"
echo "  • MongoDB Database: ✓ Running"
echo ""
echo "🌐 Access URLs:"
echo "  • Frontend: http://localhost:3000"
echo "  • Backend API: http://localhost:5000"
echo "  • API Health: http://localhost:5000/health"
echo "  • Fabric Health: http://localhost:5000/api/v1/fabric/health"
echo "  • MongoDB Express: http://localhost:8081 (admin/admin123)"
echo ""
echo "🔐 Default Login Credentials:"
echo "  • Email: admin@ibn.com"
echo "  • Password: admin123"
echo ""
echo "📝 Logs:"
echo "  • Backend logs: docker-compose -f backend/docker-compose.yml logs -f"
echo "  • Fabric logs: docker logs peer0.ibn.ictu.edu.vn"
echo "  • Orderer logs: docker logs orderer.ictu.edu.vn"
echo "  • Frontend logs: Check terminal where npm run dev is running"
echo ""
echo "🧪 Testing Commands:"
echo "  • Test Fabric integration: cd backend && python test_fabric_integration.py"
echo "  • Test chaincode: cd fabric-ibn-network/deployment-package && ./ibn-network.sh test"
echo "  • Check network status: cd fabric-ibn-network/deployment-package && ./ibn-network.sh status"
echo ""
echo "🛑 To stop all services:"
echo "  • Run: ./stop-ibn.sh"
echo ""

# Keep script running to show logs (optional)
if [ "$1" = "--logs" ]; then
    print_status "Showing live logs (Ctrl+C to exit)..."
    echo ""
    docker-compose -f backend/docker-compose.yml logs -f
fi
