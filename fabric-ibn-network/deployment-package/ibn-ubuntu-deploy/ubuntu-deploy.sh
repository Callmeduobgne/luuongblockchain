#!/bin/bash

# 🐧 Ubuntu Server Deployment Script
# Run this script on Ubuntu server to deploy Ibn Blockchain Network

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

print_header() { echo -e "${PURPLE}═══════════════════════════════════════${NC}"; echo -e "${PURPLE}$1${NC}"; echo -e "${PURPLE}═══════════════════════════════════════${NC}"; }
print_success() { echo -e "${GREEN}✅ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }

print_header "IBN BLOCKCHAIN - UBUNTU DEPLOYMENT"

# Check if running on Ubuntu
check_ubuntu() {
    print_info "Checking Ubuntu environment..."
    
    if ! grep -q "Ubuntu" /etc/os-release 2>/dev/null; then
        print_error "This script requires Ubuntu Linux"
        exit 1
    fi
    
    print_success "Running on Ubuntu $(lsb_release -rs)"
}

# Install Docker if needed
install_docker() {
    print_info "Checking Docker installation..."
    
    if ! command -v docker &> /dev/null; then
        print_warning "Docker not found. Installing Docker..."
        curl -fsSL https://get.docker.com -o get-docker.sh
        sudo sh get-docker.sh
        sudo usermod -aG docker $USER
        print_success "Docker installed. Please logout and login again, then re-run this script."
        exit 0
    fi
    
    # Check if user is in docker group
    if ! groups $USER | grep -q docker; then
        print_warning "Adding user to docker group..."
        sudo usermod -aG docker $USER
        print_warning "Please logout and login again, then re-run this script."
        exit 0
    fi
    
    # Test Docker
    if ! docker ps &>/dev/null; then
        print_error "Docker permission denied. Try: sudo systemctl start docker"
        exit 1
    fi
    
    print_success "Docker is ready"
}

# Install Docker Compose if needed
install_docker_compose() {
    print_info "Checking Docker Compose..."
    
    if ! command -v docker-compose &> /dev/null; then
        print_warning "Installing Docker Compose..."
        sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
        sudo chmod +x /usr/local/bin/docker-compose
    fi
    
    print_success "Docker Compose $(docker-compose --version)"
}

# Generate crypto materials
generate_crypto() {
    print_info "Generating crypto materials..."
    
    # Clean old materials
    rm -rf crypto-config-cryptogen
    
    # Generate certificates
    ./bin/cryptogen generate --config=crypto-config.yaml --output="crypto-config-cryptogen"
    
    if [ ! -d "crypto-config-cryptogen" ]; then
        print_error "Failed to generate crypto materials"
        exit 1
    fi
    
    CERT_COUNT=$(find crypto-config-cryptogen -name "*.pem" | wc -l)
    print_success "Generated $CERT_COUNT certificates"
}

# Generate channel artifacts
generate_artifacts() {
    print_info "Generating channel artifacts..."
    
    # Clean old artifacts
    rm -rf channel-artifacts-new
    mkdir -p channel-artifacts-new
    
    # Set Fabric config path
    export FABRIC_CFG_PATH="$PWD"
    
    # Generate genesis block
    ./bin/configtxgen -profile IbnOrdererGenesis -channelID system-channel -outputBlock ./channel-artifacts-new/genesis.block
    
    # Generate channel transaction
    ./bin/configtxgen -profile IbnChannel -outputCreateChannelTx ./channel-artifacts-new/channel.tx -channelID mychannel
    
    # Generate anchor peer configs
    ./bin/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts-new/IbnMSPanchors.tx -channelID mychannel -asOrg IbnMSP
    ./bin/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts-new/Partner1MSPanchors.tx -channelID mychannel -asOrg Partner1MSP
    ./bin/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts-new/Partner2MSPanchors.tx -channelID mychannel -asOrg Partner2MSP
    
    if [ ! -f "channel-artifacts-new/genesis.block" ]; then
        print_error "Failed to generate genesis block"
        exit 1
    fi
    
    print_success "Channel artifacts generated"
}

# Start blockchain network
start_network() {
    print_info "Starting blockchain network..."
    
    # Stop any existing network
    docker-compose down &>/dev/null || true
    
    # Start network
    docker-compose up -d
    
    # Wait for containers
    print_info "Waiting for containers to start..."
    sleep 15
    
    # Check container status
    RUNNING=$(docker-compose ps -q | wc -l)
    if [ "$RUNNING" -ne 5 ]; then
        print_error "Expected 5 containers, got $RUNNING"
        docker-compose ps
        exit 1
    fi
    
    print_success "All containers started"
}

# Create and join channel
setup_channel() {
    print_info "Setting up channel..."
    
    # Create channel
    docker exec cli peer channel create \
        -o orderer.ictu.edu.vn:7050 \
        -c mychannel \
        -f ./channel-artifacts/channel.tx \
        --tls \
        --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem
    
    sleep 3
    
    # Join Ibn peer
    docker exec cli peer channel join -b mychannel.block
    
    # Join Partner1 peer
    docker exec \
        -e CORE_PEER_LOCALMSPID=Partner1MSP \
        -e CORE_PEER_ADDRESS=peer0.partner1.example.com:8051 \
        -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.example.com/users/Admin@partner1.example.com/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.example.com/peers/peer0.partner1.example.com/tls/ca.crt \
        cli peer channel join -b mychannel.block
    
    # Join Partner2 peer
    docker exec \
        -e CORE_PEER_LOCALMSPID=Partner2MSP \
        -e CORE_PEER_ADDRESS=peer0.partner2.example.com:9051 \
        -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.example.com/users/Admin@partner2.example.com/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.example.com/peers/peer0.partner2.example.com/tls/ca.crt \
        cli peer channel join -b mychannel.block
    
    print_success "All peers joined channel"
}

# Deploy chaincode (THIS WILL WORK ON UBUNTU!)
deploy_chaincode() {
    print_info "🔗 Deploying chaincode (Docker-in-Docker enabled)..."
    
    # Package chaincode
    docker exec cli peer lifecycle chaincode package ibn-basic.tar.gz \
        --path /opt/gopath/src/github.com/chaincode/ibn-basic \
        --lang golang \
        --label ibn-basic_1.0
    
    # Install on Ibn peer
    docker exec cli peer lifecycle chaincode install ibn-basic.tar.gz
    
    # Install on Partner1 peer
    docker exec \
        -e CORE_PEER_LOCALMSPID=Partner1MSP \
        -e CORE_PEER_ADDRESS=peer0.partner1.example.com:8051 \
        -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.example.com/users/Admin@partner1.example.com/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.example.com/peers/peer0.partner1.example.com/tls/ca.crt \
        cli peer lifecycle chaincode install ibn-basic.tar.gz
    
    # Install on Partner2 peer
    docker exec \
        -e CORE_PEER_LOCALMSPID=Partner2MSP \
        -e CORE_PEER_ADDRESS=peer0.partner2.example.com:9051 \
        -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.example.com/users/Admin@partner2.example.com/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.example.com/peers/peer0.partner2.example.com/tls/ca.crt \
        cli peer lifecycle chaincode install ibn-basic.tar.gz
    
    # Get package ID
    PACKAGE_ID=$(docker exec cli peer lifecycle chaincode queryinstalled | grep "ibn-basic_1.0" | cut -d: -f3 | cut -d, -f1)
    print_info "Package ID: $PACKAGE_ID"
    
    # Approve for Ibn org
    docker exec cli peer lifecycle chaincode approveformyorg \
        -o orderer.ictu.edu.vn:7050 \
        --channelID mychannel \
        --name ibn-basic \
        --version 1.0 \
        --package-id $PACKAGE_ID \
        --sequence 1 \
        --tls \
        --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem
    
    # Approve for Partner1 org
    docker exec \
        -e CORE_PEER_LOCALMSPID=Partner1MSP \
        -e CORE_PEER_ADDRESS=peer0.partner1.example.com:8051 \
        -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.example.com/users/Admin@partner1.example.com/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.example.com/peers/peer0.partner1.example.com/tls/ca.crt \
        cli peer lifecycle chaincode approveformyorg \
        -o orderer.ictu.edu.vn:7050 \
        --channelID mychannel \
        --name ibn-basic \
        --version 1.0 \
        --package-id $PACKAGE_ID \
        --sequence 1 \
        --tls \
        --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem
    
    # Approve for Partner2 org
    docker exec \
        -e CORE_PEER_LOCALMSPID=Partner2MSP \
        -e CORE_PEER_ADDRESS=peer0.partner2.example.com:9051 \
        -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.example.com/users/Admin@partner2.example.com/msp \
        -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.example.com/peers/peer0.partner2.example.com/tls/ca.crt \
        cli peer lifecycle chaincode approveformyorg \
        -o orderer.ictu.edu.vn:7050 \
        --channelID mychannel \
        --name ibn-basic \
        --version 1.0 \
        --package-id $PACKAGE_ID \
        --sequence 1 \
        --tls \
        --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem
    
    # Commit chaincode
    docker exec cli peer lifecycle chaincode commit \
        -o orderer.ictu.edu.vn:7050 \
        --channelID mychannel \
        --name ibn-basic \
        --version 1.0 \
        --sequence 1 \
        --tls \
        --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
        --peerAddresses peer0.ibn.ictu.edu.vn:7051 \
        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt \
        --peerAddresses peer0.partner1.example.com:8051 \
        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.example.com/peers/peer0.partner1.example.com/tls/ca.crt \
        --peerAddresses peer0.partner2.example.com:9051 \
        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.example.com/peers/peer0.partner2.example.com/tls/ca.crt
    
    sleep 5
    
    # Initialize ledger
    print_info "Initializing ledger..."
    docker exec cli peer chaincode invoke \
        -o orderer.ictu.edu.vn:7050 \
        --tls \
        --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
        -C mychannel \
        -n ibn-basic \
        --peerAddresses peer0.ibn.ictu.edu.vn:7051 \
        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt \
        --peerAddresses peer0.partner1.example.com:8051 \
        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.example.com/peers/peer0.partner1.example.com/tls/ca.crt \
        --peerAddresses peer0.partner2.example.com:9051 \
        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.example.com/peers/peer0.partner2.example.com/tls/ca.crt \
        -c '{"function":"InitLedger","Args":[]}'
    
    print_success "Chaincode deployed and initialized!"
}

# Test chaincode
test_chaincode() {
    print_info "🧪 Testing chaincode..."
    
    sleep 3
    
    # Test query
    print_info "Testing GetAllAssets..."
    docker exec cli peer chaincode query \
        -C mychannel \
        -n ibn-basic \
        -c '{"function":"GetAllAssets","Args":[]}'
    
    echo ""
    print_info "Testing CreateAsset..."
    docker exec cli peer chaincode invoke \
        -o orderer.ictu.edu.vn:7050 \
        --tls \
        --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
        -C mychannel \
        -n ibn-basic \
        --peerAddresses peer0.ibn.ictu.edu.vn:7051 \
        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt \
        -c '{"function":"CreateAsset","Args":["asset7","purple","20","Ubuntu-User","900"]}'
    
    sleep 2
    
    print_info "Testing ReadAsset..."
    docker exec cli peer chaincode query \
        -C mychannel \
        -n ibn-basic \
        -c '{"function":"ReadAsset","Args":["asset7"]}'
    
    print_success "All tests passed!"
}

# Main execution
main() {
    echo "🕒 $(date)"
    echo ""
    
    check_ubuntu
    install_docker
    install_docker_compose
    generate_crypto
    generate_artifacts
    start_network
    setup_channel
    deploy_chaincode
    test_chaincode
    
    print_header "🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!"
    
    echo ""
    print_success "✅ Ibn Blockchain Network is fully operational on Ubuntu!"
    print_success "✅ All 5 containers running"
    print_success "✅ All peers joined channel 'mychannel'"
    print_success "✅ Chaincode 'ibn-basic' deployed and working"
    print_success "✅ Docker-in-Docker fully functional"
    
    echo ""
    print_info "🚀 Quick test commands:"
    echo "docker exec cli peer chaincode query -C mychannel -n ibn-basic -c '{\"function\":\"GetAllAssets\",\"Args\":[]}'"
    echo "docker-compose ps"
    echo "docker-compose logs"
    
    echo ""
    print_info "🛑 To stop the network:"
    echo "docker-compose down"
    
    echo ""
    print_info "🔄 To restart:"
    echo "./ubuntu-deploy.sh"
}

# Handle script interruption
trap 'echo ""; print_warning "Deployment interrupted"; exit 1' INT

# Run main function
main "$@"
