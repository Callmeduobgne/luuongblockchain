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
