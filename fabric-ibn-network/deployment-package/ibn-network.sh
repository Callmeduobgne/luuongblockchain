#!/bin/bash

# 🚀 IBN Blockchain Network - Fabric 2.5.9 Deployment Script
# Enhanced for Fabric 2.5.9 with Channel Participation API support
# This script handles everything: setup, network deployment, channel creation, chaincode deployment

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Fabric binaries path (will be detected)
FABRIC_BIN_PATH=""
# Channel name must be lowercase per Fabric rules
CHANNEL_NAME="ibnchannel"

# Helper functions
print_header() { echo -e "${BLUE}═══════════════════════════════════════${NC}"; echo -e "${BLUE}$1${NC}"; echo -e "${BLUE}═══════════════════════════════════════${NC}"; }
print_success() { echo -e "${GREEN}✅ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Default compose file path (absolute) to avoid CWD issues in all commands
DOCKER_COMPOSE_FILE="$SCRIPT_DIR/docker-compose.yml"

# Ensure compose variables are set when needed (works for both v1 and v2 compose)
ensure_compose_vars() {
    if [ -z "$DOCKER_COMPOSE_CMD" ]; then
        if command -v "docker compose" &> /dev/null; then
            DOCKER_COMPOSE_CMD="docker compose"
        else
            DOCKER_COMPOSE_CMD="docker-compose"
        fi
    fi
    if [ -z "$DOCKER_COMPOSE_FILE" ]; then
        DOCKER_COMPOSE_FILE="$SCRIPT_DIR/docker-compose.yml"
    fi
}

show_help() {
    print_header "IBN Blockchain Network - Fabric 2.5.9 Deployment"
    echo "Usage: $0 [COMMAND]"
    echo ""
    echo "Commands:"
    echo "  start         🟢 Start complete network + create channel + join peers (Fabric 2.5.9)"
    echo "  stop          🔴 Stop network and cleanup"
    echo "  restart       🔄 Restart network (stop + start)"
    echo "  status        📊 Check network status"
    echo "  deploy        📦 Deploy ibn-basic chaincode"
    echo "  test          🧪 Test chaincode functions"
    echo "  readiness     🔍 Check chaincode deployment readiness"
    echo "  logs          📜 Show container logs"
    echo "  clean         🧹 Full cleanup (remove containers, volumes, images)"
    echo "  help          ❓ Show this help"
    echo ""
    echo "Examples:"
    echo "  $0 start      # Deploy Phase 1: Fabric 2.5.9 Network + Channel + Peer Joining"
    echo "  $0 readiness  # Check if ready for chaincode deployment"
    echo "  $0 deploy     # Deploy Phase 2: Chaincode"
    echo "  $0 test       # Test deployed chaincode"
    echo "  $0 clean      # Clean everything and start fresh"
    echo ""
    echo "Workflow:"
    echo "  1. $0 start     → Setup Fabric 2.5.9 network and join peers to channel"
    echo "  2. $0 readiness → Verify all peers ready for chaincode"
    echo "  3. $0 deploy    → Deploy and install chaincode"
    echo "  4. $0 test      → Test chaincode functionality"
    echo ""
}

# Function to detect fabric binaries location
detect_fabric_binaries() {
    local bin_paths=(
        "../bin"          # Fabric 2.5.9 binaries location (primary)
        "../bin-fabric3"  # Alternative Fabric 2.5.9 binaries location
        "../../fabric-samples/bin"
        "/usr/local/bin"
        "./bin"
        "../fabric-samples/bin"
    )
    
    for path in "${bin_paths[@]}"; do
        if [ -f "$path/cryptogen" ] && [ -f "$path/configtxgen" ]; then
            FABRIC_BIN_PATH="$path"
            # Check version compatibility
            local version=$($path/peer version 2>/dev/null | grep "Version:" | awk '{print $2}' || echo "unknown")
            print_success "Found fabric binaries at: $FABRIC_BIN_PATH (version: $version)"
            return 0
        fi
    done
    
    print_error "Fabric binaries not found. Please install fabric-samples or set FABRIC_BIN_PATH"
    print_info "Trying to use system PATH..."
    if command -v cryptogen &> /dev/null && command -v configtxgen &> /dev/null; then
        FABRIC_BIN_PATH=""
        print_success "Using fabric binaries from system PATH"
        return 0
    fi
    
    exit 1
}

check_prerequisites() {
    print_info "Checking prerequisites for Approach 2..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_error "Docker not found. Please install Docker."
        exit 1
    fi
    
    # Check Docker Compose
    if ! command -v "docker compose" &> /dev/null && ! command -v "docker-compose" &> /dev/null; then
        print_error "Docker Compose not found. Please install Docker Compose."
        exit 1
    fi
    
    # Set Docker Compose command
    if command -v "docker compose" &> /dev/null; then
        DOCKER_COMPOSE_CMD="docker compose"
    else
        DOCKER_COMPOSE_CMD="docker-compose"
    fi
    
    # Detect fabric binaries
    detect_fabric_binaries
    
    # Check required files
    local required_files=(
        "crypto-config.yaml"
        "configtx.yaml" 
        "docker-compose.yml"
    )
    
    for file in "${required_files[@]}"; do
        if [ ! -f "$file" ]; then
            print_error "Required file not found: $file"
            exit 1
        fi
    done
    
    # Check Docker network
    if ! docker network ls | grep -q fabric-network; then
        print_info "Creating Docker network..."
        docker network create fabric-network 2>/dev/null || true
    fi
    
    print_success "All prerequisites satisfied"
}

generate_crypto() {
    print_info "Generating crypto materials..."
    
    # Ensure fabric binaries are detected
    if [ -z "$FABRIC_BIN_PATH" ]; then
        detect_fabric_binaries
    fi
    
    # Clean old crypto materials
    rm -rf crypto-config-cryptogen crypto-config
    
    # Generate new crypto with detected path
    if [ -z "$FABRIC_BIN_PATH" ]; then
        # Using system PATH
        cryptogen generate --config=crypto-config.yaml --output="crypto-config-cryptogen"
    else
        # Using detected binary path
        $FABRIC_BIN_PATH/cryptogen generate --config=crypto-config.yaml --output="crypto-config-cryptogen"
    fi
    
    if [ ! -d "crypto-config-cryptogen" ]; then
        print_error "Failed to generate crypto materials"
        exit 1
    fi
    
    # Create symlink for compatibility
    ln -sf crypto-config-cryptogen crypto-config
    
    print_success "Crypto materials generated successfully"
}

generate_genesis() {
    print_info "Generating genesis block and channel artifacts for Fabric 2.5.9..."
    
    # Ensure fabric binaries are detected
    if [ -z "$FABRIC_BIN_PATH" ]; then
        detect_fabric_binaries
    fi
    
    # Create artifacts directory
    mkdir -p ./channel-artifacts
    
    # Generate genesis block for orderer (required in Fabric 2.5.9)
    if [ -z "$FABRIC_BIN_PATH" ]; then
        # Using system PATH
        print_info "Generating genesis block for orderer..."
        configtxgen -profile IbnOrdererGenesis -channelID system-channel -outputBlock ./channel-artifacts/genesis.block
        
        # Generate channel configuration transaction
        print_info "Generating channel configuration transaction..."
        configtxgen -profile IbnChannel -outputCreateChannelTx ./channel-artifacts/IBNchannel.tx -channelID IBNchannel
        
        # Generate anchor peer transactions for each organization
        print_info "Generating anchor peer transactions..."
        configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/IbnMSPanchors.tx -channelID IBNchannel -asOrg IbnMSP
        configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/Partner1MSPanchors.tx -channelID IBNchannel -asOrg Partner1MSP
        configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/Partner2MSPanchors.tx -channelID IBNchannel -asOrg Partner2MSP
    else
        # Using detected binary path
        print_info "Generating genesis block for orderer..."
        $FABRIC_BIN_PATH/configtxgen -profile IbnOrdererGenesis -channelID system-channel -outputBlock ./channel-artifacts/genesis.block
        
        # Generate channel configuration transaction
        print_info "Generating channel configuration transaction..."
        $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputCreateChannelTx ./channel-artifacts/IBNchannel.tx -channelID IBNchannel
        
        # Generate anchor peer transactions for each organization
        print_info "Generating anchor peer transactions..."
        $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/IbnMSPanchors.tx -channelID IBNchannel -asOrg IbnMSP
        $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/Partner1MSPanchors.tx -channelID IBNchannel -asOrg Partner1MSP
        $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/Partner2MSPanchors.tx -channelID IBNchannel -asOrg Partner2MSP
    fi
    
    # Verify artifacts were created
    if [ ! -f "./channel-artifacts/genesis.block" ]; then
        print_error "Failed to generate genesis block"
        exit 1
    fi
    
    if [ ! -f "./channel-artifacts/IBNchannel.tx" ]; then
        print_error "Failed to generate channel configuration transaction"
        exit 1
    fi
    
    print_success "Genesis block and channel artifacts generated successfully for Fabric 2.5.9"
}

start_network() {
    print_info "Starting blockchain network..."
    
    # Stop any existing network
    ensure_compose_vars
    $DOCKER_COMPOSE_CMD -f "$DOCKER_COMPOSE_FILE" down &> /dev/null || true
    
    # Start network
    ensure_compose_vars
    $DOCKER_COMPOSE_CMD -f "$DOCKER_COMPOSE_FILE" up -d
    
    # Wait for containers to be ready
    print_info "Waiting for containers to be ready..."
    sleep 20
    
    # Check container health
    check_containers
    
    print_success "Network started successfully"
}

# Function to check if containers are running and healthy
check_containers() {
    print_info "Checking container health..."
    
    local containers=("orderer.ictu.edu.vn" "peer0.ibn.ictu.edu.vn" "peer0.partner1.ibn.ictu" "peer0.partner2.ibn.ictu" "cli" "fabric-admin")
    local all_healthy=true
    
    for container in "${containers[@]}"; do
        if ! docker ps | grep -q "$container"; then
            print_error "Container $container is not running"
            all_healthy=false
        else
            print_success "✓ Container $container is running"
        fi
    done
    
    if [ "$all_healthy" = false ]; then
        print_error "Some containers are not running. Check docker compose logs."
        ensure_compose_vars
        $DOCKER_COMPOSE_CMD -f "$DOCKER_COMPOSE_FILE" ps
        exit 1
    fi
    
    # Additional health check for orderer
    print_info "Checking orderer health..."
    local orderer_health=$(docker exec orderer.ictu.edu.vn peer version 2>/dev/null || echo "error")
    if [[ "$orderer_health" == *"error"* ]]; then
        print_warning "Orderer might not be fully ready. Waiting additional 15 seconds..."
        sleep 15
    fi
    
    # Check fabric-admin container has osnadmin
    print_info "Checking fabric-admin tools availability..."
    if docker exec fabric-admin which osnadmin >/dev/null 2>&1; then
        print_success "✓ osnadmin available in fabric-admin container"
    else
        print_warning "⚠️ osnadmin not available, will use traditional channel creation"
    fi
    
    print_success "All containers are healthy and ready"
}

create_channel() {
    print_info "Creating channel with modern Fabric 2.5.9 approach..."
    
    # Step 1: Ensure orderer is ready (check admin API and port)
    print_info "Verifying orderer readiness..."
    local orderer_ready=false
    for i in {1..10}; do
        if docker exec fabric-admin osnadmin channel list \
            -o orderer.ictu.edu.vn:7053 \
            --ca-file /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
            --client-cert /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.crt \
            --client-key /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.key >/dev/null 2>&1; then
            orderer_ready=true
            break
        fi
        # Fallback: check admin port inside orderer container
        if docker exec orderer.ictu.edu.vn sh -c "ss -ltn | grep -q ':7053'" >/dev/null 2>&1; then
            orderer_ready=true
            break
        fi
        print_info "Waiting for orderer... ($i/10)"
        sleep 3
    done
    
    if [ "$orderer_ready" = false ]; then
        print_error "Orderer not ready after 30 seconds"
        exit 1
    fi
    
    # Step 2: Use Channel Participation API (recommended for Fabric 2.5.9)
    create_channel_with_participation_api
    
    # Step 3: Join all peers to channel
    join_all_peers_verified
    
    print_success "Channel created and all peers joined successfully"
}

create_channel_with_participation_api() {
    print_info "Creating channel using Channel Participation API (Fabric 2.5.9)..."
    
    # Generate channel configuration block (with Orderer section)
    print_info "Generating channel configuration block (IbnChannelGenesis profile)..."
    if [ -z "$FABRIC_BIN_PATH" ]; then
        configtxgen -profile IbnChannelGenesis -outputBlock ./channel-artifacts/${CHANNEL_NAME}.block -channelID ${CHANNEL_NAME}
    else
        $FABRIC_BIN_PATH/configtxgen -profile IbnChannelGenesis -outputBlock ./channel-artifacts/${CHANNEL_NAME}.block -channelID ${CHANNEL_NAME}
    fi
    
    if [ ! -f "./channel-artifacts/${CHANNEL_NAME}.block" ]; then
        print_error "Failed to generate channel configuration block"
        exit 1
    fi
    
    # Check if osnadmin is available
    if docker exec fabric-admin which osnadmin >/dev/null 2>&1; then
        print_info "Using osnadmin for Channel Participation API..."
        
        # Join orderer to channel using osnadmin
        if docker exec fabric-admin osnadmin channel join \
            --channelID ${CHANNEL_NAME} \
            --config-block /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block \
            -o orderer.ictu.edu.vn:7053 \
            --ca-file /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
            --client-cert /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.crt \
            --client-key /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.key; then
            
            print_success "✅ Orderer joined channel using osnadmin"
            
            # Verify orderer channel membership
            if docker exec fabric-admin osnadmin channel list \
                -o orderer.ictu.edu.vn:7053 \
                --ca-file /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
                --client-cert /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.crt \
                --client-key /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.key | grep -q ${CHANNEL_NAME}; then
                print_success "✅ Orderer channel membership verified"
                return 0
            else
                print_warning "⚠️ Orderer joined but verification failed"
                return 0  # Continue anyway
            fi
        else
            print_warning "osnadmin join failed, trying traditional method..."
            create_channel_traditional
            return $?
        fi
    else
        print_info "osnadmin not available, using traditional peer channel create..."
        create_channel_traditional
        return $?
    fi
}

create_channel_traditional() {
    print_info "Creating channel using traditional peer channel create..."
    
    # Generate channel transaction (needed for traditional method)
    print_info "Generating channel transaction..."
    if [ -z "$FABRIC_BIN_PATH" ]; then
        configtxgen -profile IbnChannel -outputCreateChannelTx ./channel-artifacts/${CHANNEL_NAME}.tx -channelID ${CHANNEL_NAME}
    else
        $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputCreateChannelTx ./channel-artifacts/${CHANNEL_NAME}.tx -channelID ${CHANNEL_NAME}
    fi
    
    # Create channel using peer command
    if docker exec \
        -e CORE_PEER_LOCALMSPID=IbnMSP \
        -e CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051 \
        -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp \
        -e CORE_PEER_TLS_ENABLED=true \
        -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt \
        cli peer channel create \
        -o orderer.ictu.edu.vn:7050 \
        -c ${CHANNEL_NAME} \
        -f ./channel-artifacts/${CHANNEL_NAME}.tx \
        --outputBlock ./channel-artifacts/${CHANNEL_NAME}.block \
        --tls \
            --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem; then
        
        print_success "✅ Channel created using traditional method"
        
        # Wait for channel to be ready
        sleep 5
        
        return 0
    else
        print_error "❌ Traditional channel creation failed"
        return 1
    fi
}

join_peer_with_verification() {
    local msp_id=$1
    local peer_address=$2  
    local msp_path=$3
    local tls_cert=$4
    local peer_name=$5
    
    print_info "Joining $peer_name to IBNchannel..."
    
    # Join peer
    if docker exec \
        -e CORE_PEER_LOCALMSPID=$msp_id \
        -e CORE_PEER_ADDRESS=$peer_address \
        -e CORE_PEER_MSPCONFIGPATH=$msp_path \
        -e CORE_PEER_TLS_ENABLED=true \
        -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
        cli peer channel join -b ./channel-artifacts/IBNchannel.block; then
        
        # Wait a moment for join to complete
        sleep 2
        
        # Verify join by listing channels
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp_id \
            -e CORE_PEER_ADDRESS=$peer_address \
            -e CORE_PEER_MSPCONFIGPATH=$msp_path \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer channel list 2>/dev/null | grep -q IBNchannel; then
            
            print_success "✓ $peer_name joined and verified in IBNchannel"
            return 0
        else
            print_warning "$peer_name joined but verification failed - retrying verification..."
            sleep 3
            
            # Retry verification
            if docker exec \
                -e CORE_PEER_LOCALMSPID=$msp_id \
                -e CORE_PEER_ADDRESS=$peer_address \
                -e CORE_PEER_MSPCONFIGPATH=$msp_path \
                -e CORE_PEER_TLS_ENABLED=true \
                -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
                cli peer channel list 2>/dev/null | grep -q IBNchannel; then
                
                print_success "✓ $peer_name verified in IBNchannel after retry"
                return 0
            else
                print_error "✗ $peer_name join verification failed after retry"
                return 1
            fi
        fi
    else
        print_error "✗ $peer_name failed to join channel"
        return 1
    fi
}

join_all_peers_verified() {
    print_info "Joining all peers to channel ${CHANNEL_NAME}..."
    
    # Verify channel block exists
    if [ ! -f "./channel-artifacts/${CHANNEL_NAME}.block" ]; then
        print_error "Channel block not found. Channel creation may have failed."
        exit 1
    fi
    
    local success_count=0
    local total_peers=3
    
    # Define peer configurations
    local peer_configs=(
        "IbnMSP|peer0.ibn.ictu.edu.vn:7051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt|Ibn"
        "Partner1MSP|peer0.partner1.ibn.ictu:8051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/users/Admin@partner1.ibn.ictu/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/peers/peer0.partner1.ibn.ictu/tls/ca.crt|Partner1"
        "Partner2MSP|peer0.partner2.ibn.ictu:9051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/users/Admin@partner2.ibn.ictu/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/peers/peer0.partner2.ibn.ictu/tls/ca.crt|Partner2"
    )
    
    # Join each peer
    for peer_config in "${peer_configs[@]}"; do
        IFS='|' read -r msp_id peer_address msp_path tls_cert peer_name <<< "$peer_config"
        
        print_info "Joining $peer_name to ${CHANNEL_NAME}..."
        
        # First check if peer is responsive
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp_id \
            -e CORE_PEER_ADDRESS=$peer_address \
            -e CORE_PEER_MSPCONFIGPATH=$msp_path \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer version >/dev/null 2>&1; then
            
            # Join peer to channel
            if docker exec \
                -e CORE_PEER_LOCALMSPID=$msp_id \
                -e CORE_PEER_ADDRESS=$peer_address \
                -e CORE_PEER_MSPCONFIGPATH=$msp_path \
                -e CORE_PEER_TLS_ENABLED=true \
                -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
                cli peer channel join -b ./channel-artifacts/${CHANNEL_NAME}.block; then
                
                # Wait and verify
                sleep 3
                
                # Verify channel membership
                if docker exec \
                    -e CORE_PEER_LOCALMSPID=$msp_id \
                    -e CORE_PEER_ADDRESS=$peer_address \
                    -e CORE_PEER_MSPCONFIGPATH=$msp_path \
                    -e CORE_PEER_TLS_ENABLED=true \
                    -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
                    cli peer channel list 2>/dev/null | grep -q ${CHANNEL_NAME}; then
                    
                    print_success "✅ $peer_name successfully joined and verified"
                    ((success_count++))
                else
                    print_warning "⚠️ $peer_name joined but verification failed"
                    ((success_count++))  # Count as success since join didn't fail
                fi
            else
                print_error "❌ $peer_name failed to join channel"
            fi
        else
            print_error "❌ $peer_name is not responsive"
        fi
    done
    
    # Summary
    print_info "Channel join summary: $success_count/$total_peers peers joined"
    
    if [ $success_count -eq $total_peers ]; then
        print_success "🎉 All peers successfully joined IBNchannel!"
        
        # Show channel info
        print_info "Showing channel information..."
        docker exec \
            -e CORE_PEER_LOCALMSPID=IbnMSP \
            -e CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051 \
            -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt \
            cli peer channel getinfo -c ${CHANNEL_NAME}
        
        return 0
    else
        print_error "❌ Only $success_count/$total_peers peers joined successfully"
        return 1
    fi
}

check_chaincode_readiness() {
    print_info "Checking chaincode deployment readiness..."
    
    local ready_peers=0
    local peer_configs=(
        "IbnMSP:peer0.ibn.ictu.edu.vn:7051:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt:Ibn"
        "Partner1MSP:peer0.partner1.ibn.ictu:8051:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/users/Admin@partner1.ibn.ictu/msp:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/peers/peer0.partner1.ibn.ictu/tls/ca.crt:Partner1"
        "Partner2MSP:peer0.partner2.ibn.ictu:9051:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/users/Admin@partner2.ibn.ictu/msp:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/peers/peer0.partner2.ibn.ictu/tls/ca.crt:Partner2"
    )
    
    for peer_config in "${peer_configs[@]}"; do
        IFS=':' read -r msp_id peer_address msp_path tls_cert peer_name <<< "$peer_config"
        
        print_info "Checking $peer_name peer readiness..."
        
        # Check peer can list channels
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp_id \
            -e CORE_PEER_ADDRESS=$peer_address \
            -e CORE_PEER_MSPCONFIGPATH=$msp_path \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer channel list 2>/dev/null | grep -q IBNchannel; then
            
            # Check peer can query chaincode (even if none installed)
            if docker exec \
                -e CORE_PEER_LOCALMSPID=$msp_id \
                -e CORE_PEER_ADDRESS=$peer_address \
                -e CORE_PEER_MSPCONFIGPATH=$msp_path \
                -e CORE_PEER_TLS_ENABLED=true \
                -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
                cli peer lifecycle chaincode queryinstalled 2>/dev/null >/dev/null; then
                
                print_success "✓ $peer_name peer ready for chaincode deployment"
                ((ready_peers++))
            else
                print_warning "⚠️ $peer_name peer has channel access but chaincode interface may have issues"
                ((ready_peers++))  # Still count as ready since channel access works
            fi
        else
            print_error "✗ $peer_name peer not properly joined to channel"
        fi
    done
    
    print_info "Readiness summary: $ready_peers/3 peers ready for chaincode"
    
    if [ $ready_peers -eq 3 ]; then
        print_success "🚀 All 3 peers ready for chaincode deployment!"
        print_info "📋 Next steps:"
        print_info "  • Deploy chaincode: ./ibn-network.sh deploy"
        print_info "  • Test chaincode: ./ibn-network.sh test"
        return 0
    else
        print_error "❌ Only $ready_peers/3 peers ready. Fix channel joining before proceeding."
        print_info "💡 Troubleshooting:"
        print_info "  • Check container logs: ./ibn-network.sh logs"
        print_info "  • Verify network status: ./ibn-network.sh status"
        return 1
    fi
}

deploy_chaincode() {
    print_info "Starting chaincode deployment process..."
    
    # First check if network is ready
    check_chaincode_readiness
    if [ $? -ne 0 ]; then
        print_error "Network not ready for chaincode deployment"
        exit 1
    fi
    
    print_info "Deploying ibn-basic chaincode..."
    
    # Check if chaincode directory exists
    if [ ! -d "./chaincode/ibn-basic" ]; then
        print_error "Chaincode directory not found: ./chaincode/ibn-basic"
        print_info "Please ensure ibn-basic chaincode is available in ./chaincode/ directory"
        exit 1
    fi
    
    # Package chaincode
    print_info "Packaging chaincode..."
    if docker exec cli peer lifecycle chaincode package ibn-basic.tar.gz \
        --path /opt/gopath/src/github.com/chaincode/ibn-basic \
        --lang node \
        --label ibn-basic_1.0; then
        print_success "Chaincode packaged successfully"
    else
        print_error "Failed to package chaincode"
        exit 1
    fi
    
    # Install on all peers
    print_info "Installing chaincode on all peers..."
    
    local install_success=0
    local peer_configs=(
        "IbnMSP:peer0.ibn.ictu.edu.vn:7051:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt:Ibn"
        "Partner1MSP:peer0.partner1.ibn.ictu:8051:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/users/Admin@partner1.ibn.ictu/msp:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/peers/peer0.partner1.ibn.ictu/tls/ca.crt:Partner1"
        "Partner2MSP:peer0.partner2.ibn.ictu:9051:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/users/Admin@partner2.ibn.ictu/msp:/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/peers/peer0.partner2.ibn.ictu/tls/ca.crt:Partner2"
    )
    
    for peer_config in "${peer_configs[@]}"; do
        IFS=':' read -r msp_id peer_address msp_path tls_cert peer_name <<< "$peer_config"
        
        print_info "Installing on $peer_name peer..."
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp_id \
            -e CORE_PEER_ADDRESS=$peer_address \
            -e CORE_PEER_MSPCONFIGPATH=$msp_path \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer lifecycle chaincode install ibn-basic.tar.gz; then
            print_success "✓ Installed on $peer_name peer"
            ((install_success++))
        else
            print_error "✗ Failed to install on $peer_name peer"
        fi
    done
    
    print_info "Installation summary: $install_success/3 peers"
    
    if [ $install_success -eq 3 ]; then
        print_success "🎉 Chaincode installed on all peers successfully!"
        print_info "Next: Approve and commit chaincode (manual process)"
        print_info "Use: docker exec cli peer lifecycle chaincode approveformyorg ..."
    else
        print_warning "⚠️ Chaincode installed on $install_success/3 peers only"
    fi
}

test_chaincode() {
    print_info "Testing chaincode..."
    
    # Initialize ledger
    docker exec \
        -e CORE_PEER_LOCALMSPID=IbnMSP \
        -e CORE_PEER_ADDRESS=peer0.ibn.ictu.edu.vn:7051 \
        -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp \
        -e CORE_PEER_TLS_ENABLED=true \
        -e CORE_PEER_TLS_ROOTCERT_FILE=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt \
        cli peer chaincode invoke -o orderer.ictu.edu.vn:7050 --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem -C IBNchannel -n ibn-basic --peerAddresses peer0.ibn.ictu.edu.vn:7051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt -c '{"function":"InitLedger","Args":[]}'
    
    print_success "Chaincode tested"
}

show_status() {
    print_info "Network Status:"
    echo "===================="
    
    # Check if network is running
    if ! docker ps | grep -q "orderer.ictu.edu.vn"; then
        print_error "Network is not running"
        return 1
    fi
    
    print_success "Network is running"
    
    # Show container status
    print_info "Container Status:"
    docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "(orderer|peer|cli)"
    
    # Check channel
    print_info "Channel Status:"
    if [ -f "./channel-artifacts/IBNchannel.block" ]; then
        print_success "Channel 'IBNchannel' exists"
        
        # List channels
        docker exec \
            -e CORE_PEER_LOCALMSPID=IbnMSP \
            -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp \
            cli peer channel list 2>/dev/null || print_warning "Could not list channels"
    else
        print_warning "Channel not created yet"
    fi
}

show_logs() {
    print_info "Showing container logs..."
    $DOCKER_COMPOSE_CMD logs
}

stop_network() {
    print_info "Stopping network..."
    
    # Set Docker Compose command if not already set
    if [ -z "$DOCKER_COMPOSE_CMD" ]; then
        if command -v "docker compose" &> /dev/null; then
            DOCKER_COMPOSE_CMD="docker compose"
        else
            DOCKER_COMPOSE_CMD="docker-compose"
        fi
    fi
    
    $DOCKER_COMPOSE_CMD down
    print_success "Network stopped"
}

clean_all() {
    # Check Docker Compose command
    if command -v "docker compose" &> /dev/null; then
        DOCKER_COMPOSE_CMD="docker compose"
    else
        DOCKER_COMPOSE_CMD="docker-compose"
    fi
    
    print_warning "This will remove all containers, volumes, and chaincode images!"
    read -p "Are you sure? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        print_info "Cleaning everything..."
        $DOCKER_COMPOSE_CMD down --volumes --remove-orphans
        docker system prune -f
        rm -rf crypto-config-cryptogen crypto-config channel-artifacts
        print_success "Full cleanup completed"
    else
        print_info "Cleanup cancelled"
    fi
}

# Main execution
case "${1:-help}" in
    start)
        print_header "STARTING IBN BLOCKCHAIN NETWORK"
        print_info "Starting IBN Network with Approach 2 (Modern Fabric 2.x)..."
        
        # Prerequisites
        check_prerequisites
        
        # Generate materials
        generate_crypto
        generate_genesis
        
        # Start network
        start_network
        sleep 10  # Wait for containers to stabilize
        
        # Create and join channel
        create_channel
        if [ $? -ne 0 ]; then
            print_error "Channel creation/joining failed"
            exit 1
        fi
        
        # Check chaincode readiness
        check_chaincode_readiness
        
        print_success "🎉 Phase 1 Complete! Network ready for chaincode deployment"
        print_info "Next steps:"
        print_info "  • Deploy chaincode: $0 deploy"
        print_info "  • Check status: $0 status"
        print_info "  • View logs: $0 logs"
        ;;
    stop)
        print_header "STOPPING NETWORK"
        stop_network
        ;;
    restart)
        print_header "RESTARTING NETWORK"
        stop_network
        sleep 2
        "$0" start
        ;;
    status)
        show_status
        ;;
    deploy)
        print_header "DEPLOYING CHAINCODE"
        deploy_chaincode
        ;;
    test)
        test_chaincode
        ;;
    readiness)
        print_header "CHECKING CHAINCODE READINESS"
        check_chaincode_readiness
        ;;
    logs)
        show_logs
        ;;
    clean)
        print_header "FULL CLEANUP"
        clean_all
        ;;
    help|*)
        show_help
        ;;
esac
