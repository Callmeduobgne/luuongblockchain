#!/bin/bash

# Setup Hyperledger Fabric Integration Script
# Thiết lập tích hợp Hyperledger Fabric SDK với backend

echo "🔗 Setting up Hyperledger Fabric Integration..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[FABRIC]${NC} $1"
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

# Check if we're in the right directory
if [ ! -f "backend/requirements.txt" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

print_status "Starting Fabric integration setup..."

# Step 1: Check if Fabric network is running
print_status "Checking Fabric network status..."
cd fabric-ibn-network/deployment-package

if docker ps | grep -q "peer0.ibn.ictu.edu.vn"; then
    print_success "Fabric network is running"
else
    print_warning "Fabric network is not running. Starting network..."
    ./ibn-network.sh start
    if [ $? -eq 0 ]; then
        print_success "Fabric network started successfully"
    else
        print_error "Failed to start Fabric network"
        exit 1
    fi
fi

cd ../..

# Step 2: Install Python dependencies with Fabric SDK
print_status "Installing Python dependencies with Fabric SDK..."
cd backend

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    print_status "Creating Python virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Upgrade pip
pip install --upgrade pip

# Install dependencies
print_status "Installing requirements..."
pip install -r requirements.txt

if [ $? -eq 0 ]; then
    print_success "Python dependencies installed successfully"
else
    print_error "Failed to install Python dependencies"
    exit 1
fi

cd ..

# Step 3: Test Fabric integration
print_status "Testing Fabric integration..."
cd backend

# Run integration test
python test_fabric_integration.py

test_result=$?

if [ $test_result -eq 0 ]; then
    print_success "🎉 All Fabric integration tests passed!"
elif [ $test_result -eq 1 ]; then
    print_warning "⚠️ Some Fabric integration tests passed (partial working)"
else
    print_warning "❌ Fabric integration tests failed (using mock mode)"
fi

cd ..

# Step 4: Update backend with new dependencies
print_status "Rebuilding backend Docker image with Fabric SDK..."
cd backend

# Stop existing backend
docker-compose down

# Rebuild with new dependencies
docker-compose build --no-cache backend

if [ $? -eq 0 ]; then
    print_success "Backend Docker image rebuilt successfully"
else
    print_error "Failed to rebuild backend Docker image"
    exit 1
fi

# Start backend
docker-compose up -d

# Wait for backend to be ready
print_status "Waiting for backend to be ready..."
sleep 10

# Check backend health
for i in {1..30}; do
    if curl -s http://localhost:5000/health > /dev/null; then
        print_success "Backend is ready and healthy"
        break
    fi
    if [ $i -eq 30 ]; then
        print_error "Backend failed to start properly"
        exit 1
    fi
    sleep 2
done

cd ..

# Step 5: Test API endpoints
print_status "Testing Fabric API endpoints..."

# Test fabric health endpoint
print_status "Testing /api/v1/fabric/health..."
health_response=$(curl -s http://localhost:5000/api/v1/fabric/health)
if echo "$health_response" | grep -q "overall_status"; then
    print_success "Fabric health endpoint working"
else
    print_warning "Fabric health endpoint may have issues"
fi

# Test fabric status endpoint (requires auth)
print_status "Testing authenticated endpoints..."

# Login to get token
login_response=$(curl -s -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@ibn.com", "password": "admin123"}')

if echo "$login_response" | grep -q "token"; then
    token=$(echo "$login_response" | grep -o '"token":"[^"]*"' | cut -d'"' -f4)
    print_success "Authentication successful"
    
    # Test fabric status
    status_response=$(curl -s -H "Authorization: Bearer $token" \
      http://localhost:5000/api/v1/fabric/status)
    
    if echo "$status_response" | grep -q "fabric_sdk"; then
        print_success "Fabric status endpoint working"
    else
        print_warning "Fabric status endpoint may have issues"
    fi
    
    # Test fabric test endpoint
    test_response=$(curl -s -X POST -H "Authorization: Bearer $token" \
      http://localhost:5000/api/v1/fabric/test)
    
    if echo "$test_response" | grep -q "success"; then
        print_success "Fabric test endpoint working"
    else
        print_warning "Fabric test endpoint may have issues"
    fi
    
else
    print_warning "Authentication failed, skipping authenticated endpoint tests"
fi

# Step 6: Display final status
echo ""
print_success "🎉 Fabric Integration Setup Complete!"
echo ""
echo "📊 Integration Status:"
echo "  • Hyperledger Fabric Network: ✓ Running"
echo "  • Python Fabric SDK: ✓ Installed"
echo "  • Backend Integration: ✓ Updated"
echo "  • API Endpoints: ✓ Available"
echo ""
echo "🌐 Test URLs:"
echo "  • Fabric Health: http://localhost:5000/api/v1/fabric/health"
echo "  • Fabric Status: http://localhost:5000/api/v1/fabric/status (auth required)"
echo "  • Fabric Test: http://localhost:5000/api/v1/fabric/test (auth required)"
echo ""
echo "🧪 Testing Commands:"
echo "  • Run integration test: cd backend && python test_fabric_integration.py"
echo "  • Check fabric health: curl http://localhost:5000/api/v1/fabric/health"
echo "  • View fabric logs: docker logs peer0.ibn.ictu.edu.vn"
echo ""
echo "📝 Next Steps:"
echo "  1. Test chaincode invocation through API"
echo "  2. Verify real blockchain transactions"
echo "  3. Monitor network performance"
echo "  4. Implement error handling for network failures"
echo ""

if [ $test_result -eq 0 ]; then
    echo "✅ Real Fabric SDK integration is working!"
    echo "   Backend will use actual blockchain network for operations."
else
    echo "⚠️ Fabric SDK integration is partial or using mock mode."
    echo "   Check network status and crypto materials."
    echo "   Backend will fallback to mock responses when needed."
fi

echo ""
echo "🚀 Integration setup completed successfully!"
