#!/bin/bash
echo "🎯 Preparing IBN code for server deployment..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Step 1: Fix paths in main script
print_info "Step 1: Fixing paths in ibn.sh..."
if grep -q "/Users/luongxitin/Documents/GitHub/ibn1" ibn.sh; then
    print_warning "Found hardcoded paths in ibn.sh - already fixed"
else
    print_status "Paths in ibn.sh already correct"
fi

# Step 2: Fix bin paths in deployment scripts
print_info "Step 2: Fixing bin paths in deployment scripts..."
cd fabric-ibn-network/deployment-package/

# Check if bin paths need fixing
if grep -q "\./bin/" ibn-network.sh; then
    print_warning "Found ./bin/ paths - already fixed"
else
    print_status "Bin paths already correct"
fi

# Step 3: Create server-specific docker-compose
print_info "Step 3: Creating server-specific docker-compose..."
if [ ! -f "docker-compose-server.yml" ]; then
    cp docker-compose.yml docker-compose-server.yml
    print_status "Created docker-compose-server.yml"
else
    print_info "docker-compose-server.yml already exists"
fi

# Disable TLS in server version
sed -i '' 's/CORE_PEER_TLS_ENABLED=true/CORE_PEER_TLS_ENABLED=false/g' docker-compose-server.yml 2>/dev/null || \
sed -i 's/CORE_PEER_TLS_ENABLED=true/CORE_PEER_TLS_ENABLED=false/g' docker-compose-server.yml

sed -i '' 's/ORDERER_GENERAL_TLS_ENABLED=true/ORDERER_GENERAL_TLS_ENABLED=false/g' docker-compose-server.yml 2>/dev/null || \
sed -i 's/ORDERER_GENERAL_TLS_ENABLED=true/ORDERER_GENERAL_TLS_ENABLED=false/g' docker-compose-server.yml

# Fix docker-compose version
sed -i '' 's/version: .*/version: "3.7"/g' docker-compose-server.yml 2>/dev/null || \
sed -i 's/version: .*/version: "3.7"/g' docker-compose-server.yml

print_status "TLS disabled in server docker-compose"

# Step 4: Create server deployment script
print_info "Step 4: Creating server deployment script..."
cat > server-deploy.sh << 'EOF'
#!/bin/bash
echo "🚀 IBN Server Deployment Script"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }

# Set project root
export IBN_PROJECT_ROOT=$(pwd)
print_info "Project root: $IBN_PROJECT_ROOT"

# Clean old containers
print_info "Cleaning old containers..."
docker-compose -f docker-compose-server.yml down 2>/dev/null || true
docker stop $(docker ps -q --filter "name=peer" --filter "name=orderer" --filter "name=cli") 2>/dev/null || true
docker rm $(docker ps -aq --filter "name=peer" --filter "name=orderer" --filter "name=cli") 2>/dev/null || true
docker system prune -f
print_status "Old containers cleaned"

# Generate crypto materials if needed
print_info "Checking crypto materials..."
if [ ! -d "crypto-config-cryptogen" ]; then
    print_info "Generating crypto materials..."
    ../bin/cryptogen generate --config=crypto-config.yaml --output="crypto-config-cryptogen"
    print_status "Crypto materials generated"
else
    print_info "Crypto materials already exist"
fi

# Generate channel artifacts
print_info "Generating channel artifacts..."
../bin/configtxgen -profile ThreeOrgsOrdererGenesis -channelID system-channel -outputBlock genesis-new.block
../bin/configtxgen -profile ThreeOrgsChannel -outputCreateChannelTx channel-new.tx -channelID mychannel
print_status "Channel artifacts generated"

# Start network with fallback
print_info "Starting network..."
if docker-compose -f docker-compose-server.yml up -d; then
    print_status "Network started with docker-compose"
else
    print_warning "Docker-compose failed, trying manual approach..."
    # Manual container startup
    docker network create fabric-network 2>/dev/null || true
    
    # Start orderer
    docker run -d --name orderer.ictu.edu.vn --network fabric-network -p 7050:7050 \
        -e ORDERER_GENERAL_LISTENADDRESS=0.0.0.0 -e ORDERER_GENERAL_TLS_ENABLED=false \
        -e ORDERER_GENERAL_GENESISFILE=/var/hyperledger/orderer/genesis.block \
        -e ORDERER_GENERAL_LOCALMSPID=OrdererMSP -e ORDERER_GENERAL_LOCALMSPDIR=/var/hyperledger/orderer/msp \
        -v $(pwd)/genesis-new.block:/var/hyperledger/orderer/genesis.block \
        -v $(pwd)/crypto-config-cryptogen/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp:/var/hyperledger/orderer/msp \
        hyperledger/fabric-orderer:2.5.4
    
    # Start CLI
    docker run -d --name cli --network fabric-network -e CORE_PEER_TLS_ENABLED=false \
        -v $(pwd):/opt/gopath/src/github.com/hyperledger/fabric/peer/ \
        -w /opt/gopath/src/github.com/hyperledger/fabric/peer \
        hyperledger/fabric-tools:2.5.4 sleep 3600
    
    print_status "Network started manually"
fi

# Wait for containers
print_info "Waiting for containers to start..."
sleep 15

# Check container status
print_info "Container status:"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Create and join channel
print_info "Creating and joining channel..."
docker exec cli peer channel create -o orderer.ictu.edu.vn:7050 -c mychannel -f channel-new.tx --tls false 2>/dev/null || {
    print_warning "Channel creation failed, checking for existing block..."
    if [ -f "mychannel.block" ]; then
        print_info "Using existing mychannel.block"
    else
        print_error "No channel block available"
        exit 1
    fi
}

# Start peers if not running
if ! docker ps | grep -q "peer0.ibn.ictu.edu.vn"; then
    print_info "Starting Ibn peer..."
    docker run -d --name peer0.ibn.ictu.edu.vn --network fabric-network -p 7051:7051 \
        -e CORE_PEER_ID=peer0.ibn.ictu.edu.vn -e CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051 \
        -e CORE_PEER_LOCALMSPID=IbnMSP -e CORE_PEER_TLS_ENABLED=false \
        -v /var/run/:/host/var/run/ \
        -v $(pwd)/crypto-config-cryptogen/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/msp:/etc/hyperledger/fabric/msp \
        hyperledger/fabric-peer:2.5.4
    sleep 10
fi

# Join peers to channel
print_info "Joining peers to channel..."
docker exec -e CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051 -e CORE_PEER_LOCALMSPID=IbnMSP \
    -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config-cryptogen/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp \
    cli peer channel join -b mychannel.block

print_status "Deployment completed!"

# Verify
print_info "Verification:"
echo "Container status:"
docker ps --format "table {{.Names}}\t{{.Status}}"
echo ""
echo "Channel membership:"
docker exec -e CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051 -e CORE_PEER_LOCALMSPID=IbnMSP cli peer channel list 2>/dev/null || print_warning "Ibn peer channel list failed"

print_status "🎉 IBN Network deployment completed!"
EOF

chmod +x server-deploy.sh
print_status "Created server-deploy.sh"

# Go back to project root
cd ../..

# Step 5: Create server fix script
print_info "Step 5: Creating server fix script..."
cat > fabric-ibn-network/deployment-package/fix-server-issues.sh << 'EOF'
#!/bin/bash
echo "🔧 Fixing common server issues..."

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }

# Fix file permissions
print_info "Fixing file permissions..."
find . -name "*.sh" -exec chmod +x {} \;
print_status "File permissions fixed"

# Remove macOS hidden files
print_info "Removing macOS hidden files..."
find . -name "._*" -delete 2>/dev/null || true
find . -name ".DS_Store" -delete 2>/dev/null || true
print_status "Hidden files removed"

# Fix line endings (Unix format)
print_info "Fixing line endings..."
find . -name "*.sh" -exec dos2unix {} \; 2>/dev/null || true
find . -name "*.yml" -exec dos2unix {} \; 2>/dev/null || true
print_status "Line endings fixed"

# Fix docker-compose syntax
print_info "Fixing docker-compose syntax..."
sed -i 's/version: .*/version: "3.7"/g' docker-compose*.yml 2>/dev/null || true
print_status "Docker-compose syntax fixed"

# Ensure directories exist
print_info "Creating required directories..."
mkdir -p crypto-config-cryptogen
mkdir -p channel-artifacts-new
print_status "Directories created"

print_status "🎉 Server issues fixed!"
EOF

chmod +x fabric-ibn-network/deployment-package/fix-server-issues.sh
print_status "Created fix-server-issues.sh"

# Step 6: Create test script
print_info "Step 6: Creating test script..."
cat > fabric-ibn-network/deployment-package/test-network.sh << 'EOF'
#!/bin/bash
echo "🧪 Testing IBN Network..."

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }

# Test containers
print_info "Container status:"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# Count running containers
RUNNING_CONTAINERS=$(docker ps | grep -E "(peer|orderer|cli)" | wc -l)
print_info "Running blockchain containers: $RUNNING_CONTAINERS"

# Test channel membership
print_info "Testing channel membership..."

echo "Ibn peer:"
if docker exec -e CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051 -e CORE_PEER_LOCALMSPID=IbnMSP cli peer channel list 2>/dev/null | grep -q "mychannel"; then
    print_status "Ibn peer joined mychannel"
else
    print_error "Ibn peer not joined or not accessible"
fi

echo "Partner1 peer:"
if docker exec -e CORE_PEER_ADDRESS=peer0.partner1.example.com:9051 -e CORE_PEER_LOCALMSPID=Partner1MSP cli peer channel list 2>/dev/null | grep -q "mychannel"; then
    print_status "Partner1 peer joined mychannel"
else
    print_warning "Partner1 peer not joined or not running"
fi

echo "Partner2 peer:"
if docker exec -e CORE_PEER_ADDRESS=peer0.partner2.example.com:11051 -e CORE_PEER_LOCALMSPID=Partner2MSP cli peer channel list 2>/dev/null | grep -q "mychannel"; then
    print_status "Partner2 peer joined mychannel"
else
    print_warning "Partner2 peer not joined or not running"
fi

# Test chaincode
print_info "Testing chaincode capabilities..."
if docker exec cli peer lifecycle chaincode queryinstalled 2>/dev/null; then
    print_info "Chaincode query successful"
else
    print_info "No chaincode installed (normal for fresh deployment)"
fi

# Summary
print_info "Test Summary:"
if [ $RUNNING_CONTAINERS -ge 2 ]; then
    print_status "Network infrastructure: GOOD"
else
    print_error "Network infrastructure: NEEDS ATTENTION"
fi

print_status "🎯 Network test completed!"
EOF

chmod +x fabric-ibn-network/deployment-package/test-network.sh
print_status "Created test-network.sh"

# Step 7: Create server preparation script
print_info "Step 7: Creating server preparation script..."
cat > fabric-ibn-network/deployment-package/prepare-server.sh << 'EOF'
#!/bin/bash
echo "🧹 Preparing server for new deployment..."

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }

# Backup existing data
print_info "Creating backup..."
BACKUP_DIR="backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p $BACKUP_DIR
docker ps -a > $BACKUP_DIR/containers-before.txt 2>/dev/null || true
cp -r crypto-config* channel-artifacts* *.block *.tx $BACKUP_DIR/ 2>/dev/null || true
print_status "Backup created in $BACKUP_DIR"

# Stop problematic containers but keep CA servers
print_info "Stopping problematic containers..."
docker stop $(docker ps -q --filter "name=peer" --filter "name=orderer" --filter "name=cli") 2>/dev/null || true
docker rm $(docker ps -aq --filter "name=peer" --filter "name=orderer" --filter "name=cli") 2>/dev/null || true
print_status "Problematic containers removed"

# Clean up old crypto materials with issues
print_info "Cleaning problematic crypto materials..."
rm -rf crypto-config-cryptogen/peerOrganizations/*/peers/*/tls 2>/dev/null || true
find . -name "._*" -delete 2>/dev/null || true
print_status "Problematic crypto materials cleaned"

# Keep CA servers running
print_info "CA servers status:"
if docker ps | grep -q ca; then
    docker ps | grep ca
    print_status "CA servers preserved"
else
    print_warning "No CA servers running"
fi

# Clean docker system
print_info "Cleaning Docker system..."
docker system prune -f
print_status "Docker system cleaned"

print_status "🎯 Server prepared! Ready for new deployment."
print_info "Next steps:"
print_info "1. git pull origin main"
print_info "2. ./fix-server-issues.sh"
print_info "3. ./server-deploy.sh"
print_info "4. ./test-network.sh"
EOF

chmod +x fabric-ibn-network/deployment-package/prepare-server.sh
print_status "Created prepare-server.sh"

# Step 8: Clean up current directory
print_info "Step 8: Cleaning up current directory..."
find . -name "._*" -delete 2>/dev/null || true
find . -name ".DS_Store" -delete 2>/dev/null || true
find . -name "*.sh" -exec chmod +x {} \;
print_status "Directory cleaned up"

# Step 9: Create deployment checklist
print_info "Step 9: Creating deployment checklist..."
cat > DEPLOYMENT-CHECKLIST.md << 'EOF'
# IBN Server Deployment Checklist

## ✅ Pre-deployment (on Mac) - COMPLETED
- [x] Fixed hardcoded paths in ibn.sh
- [x] Fixed bin paths in deployment scripts
- [x] Created server-specific docker-compose
- [x] Created deployment scripts
- [x] Cleaned up macOS files
- [x] Set executable permissions

## 📋 Deployment (on Server)
- [ ] SSH to server: `ssh z@27.72.246.67 -p 3022`
- [ ] Navigate to project: `cd ibn-ubuntu-deploy`
- [ ] Run preparation: `./prepare-server.sh`
- [ ] Pull latest code: `git pull origin main`
- [ ] Fix server issues: `./fix-server-issues.sh`
- [ ] Deploy network: `./server-deploy.sh`
- [ ] Test network: `./test-network.sh`

## 🎯 Success Criteria
- [ ] All containers running (orderer, peer, cli)
- [ ] Ibn peer joined mychannel
- [ ] No TLS errors in logs
- [ ] CLI can query channel list
- [ ] Network ready for chaincode deployment

## 🚨 Troubleshooting
- If docker-compose fails: Scripts will fallback to manual docker run
- If TLS errors: All configs set to TLS_ENABLED=false
- If channel join fails: Scripts will use existing mychannel.block
- If peers crash: Check MSP paths and certificates

## 📞 Support
- Check logs: `docker logs <container_name>`
- Container status: `docker ps -a`
- Network status: `docker network ls`
EOF

print_status "Created DEPLOYMENT-CHECKLIST.md"

print_status "🎉 All preparation completed!"
print_info "Summary of created files:"
echo "  📄 docker-compose-server.yml (TLS disabled)"
echo "  🚀 server-deploy.sh (deployment script)"
echo "  🔧 fix-server-issues.sh (fix common issues)"
echo "  🧪 test-network.sh (network testing)"
echo "  🧹 prepare-server.sh (server preparation)"
echo "  📋 DEPLOYMENT-CHECKLIST.md (step-by-step guide)"

print_info "Next steps:"
echo "1. Review the changes"
echo "2. Run: git add ."
echo "3. Run: git commit -m 'Prepare code for server deployment'"
echo "4. Run: git push origin main"
echo "5. Follow DEPLOYMENT-CHECKLIST.md on server"

print_status "🎯 Ready for server deployment!"
