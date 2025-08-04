#!/bin/bash

# IBN Blockchain Network Stop Script
# Dừng toàn bộ hệ thống IBN

echo "🛑 Stopping IBN Blockchain Network..."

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

# Step 1: Stop Frontend
print_status "Stopping Frontend..."
if lsof -i :3000 > /dev/null 2>&1; then
    # Kill process on port 3000
    lsof -ti :3000 | xargs kill -9 2>/dev/null
    print_success "Frontend stopped"
else
    print_warning "Frontend was not running"
fi

# Step 2: Stop Backend Services
print_status "Stopping Backend Services..."
cd backend
if docker-compose ps | grep -q "Up"; then
    docker-compose down
    print_success "Backend services stopped"
else
    print_warning "Backend services were not running"
fi
cd ..

# Step 3: Stop Hyperledger Fabric Network
print_status "Stopping Hyperledger Fabric Network..."
cd fabric-ibn-network
if docker ps | grep -q "peer0.ibn.ictu.edu.vn"; then
    ./ibn.sh down
    print_success "Hyperledger Fabric network stopped"
else
    print_warning "Fabric network was not running"
fi
cd ..

# Step 4: Clean up any remaining containers
print_status "Cleaning up remaining containers..."
docker container prune -f > /dev/null 2>&1

# Step 5: Display final status
echo ""
print_success "IBN Blockchain Network has been stopped successfully!"
echo ""
echo "📊 All services are now offline:"
echo "  • Hyperledger Fabric Network: ✗ Stopped"
echo "  • Backend API Server: ✗ Stopped"
echo "  • Frontend Web App: ✗ Stopped"
echo "  • MongoDB Database: ✗ Stopped"
echo ""
echo "🚀 To start again:"
echo "  • Run: ./start-ibn.sh"
echo ""
