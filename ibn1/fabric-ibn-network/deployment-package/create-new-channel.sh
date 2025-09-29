#!/bin/bash

# Tạo Channel thật trên Fabric Network
# Script này sẽ tạo channel thực sự trên Fabric blockchain thay vì chỉ trong database

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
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

# Configuration
CHANNEL_NAME="${1:-new-channel-test}"
ORDERER_URL="orderer.ictu.edu.vn:7050"
ORDERER_TLS_URL="orderer.ictu.edu.vn:7053"
NETWORK_NAME="ibn-network"

# Paths
CRYPTO_PATH="/app/fabric-network/crypto-config-cryptogen"
ARTIFACTS_PATH="/app/fabric-network/channel-artifacts"

print_info "🚀 Starting real Fabric channel creation..."
print_info "Channel name: $CHANNEL_NAME"

# Check if required files exist
check_prerequisites() {
    print_info "Checking prerequisites..."
    
    if [ ! -f "$ARTIFACTS_PATH/system-genesis.block" ]; then
        print_error "System genesis block not found!"
        exit 1
    fi
    
    if [ ! -d "$ARTIFACTS_PATH" ]; then
        print_error "Channel artifacts directory not found!"
        exit 1
    fi
    
    print_success "Prerequisites check passed"
}

# Generate channel transaction artifacts
generate_channel_artifacts() {
    print_info "Generating channel transaction artifacts for '$CHANNEL_NAME'..."
    
    # Generate channel configuration transaction
    print_info "Creating channel configuration transaction..."
    docker exec fabric-admin configtxgen \
        -profile IbnChannel \
        -outputCreateChannelTx $ARTIFACTS_PATH/${CHANNEL_NAME}.tx \
        -channelID $CHANNEL_NAME \
        -configPath . \
        -outputFile $ARTIFACTS_PATH/${CHANNEL_NAME}.tx
    
    # Generate anchor peer updates for each organization
    print_info "Generating anchor peer transactions..."
    docker exec fabric-admin configtxgen \
        -profile IbnChannel \
        -outputAnchorPeersUpdate $ARTIFACTS_PATH/IbnMSPanchors_impl.tx \
        -channelID $CHANNEL_NAME \
        -asOrg IbnMSP \
        -configPath . \
        -outputFile $ARTIFACTS_PATH/IbnMSPanchors_impl.tx
    
    print_success "Channel artifacts generated successfully"
}

# Create channel on orderer using Channel Participation API
create_channel_on_orderer() {
    print_info "Creating channel '$CHANNEL_NAME' on orderer using Channel Participation API..."
    
    # Check if channel already exists
    if docker exec fabric-admin peer channel list 2>/dev/null | grep -q "$CHANNEL_NAME"; then
        print_warning "Channel '$CHANNEL_NAME' already exists, skipping creation"
        return 0
    fi
    
    # Create channel configuration block with all necessary components
    print_info "Creating channel configuration block..."
    
    # Create config file for the new channel
    cat > ${CHANNEL_NAME}-config.yaml << EOF
channelName: ${CHANNEL_NAME}
consortium: SampleConsortium
organizations:
  - name: IbnMSP
    mspID: IbnMSP
  - name: Partner1MSP
    mspID: Partner1MSP
  - name: Partner2MSP
    mspID: Partner2MSP
policies:
  readers:
    type: Signature
    rule: "OR('IbnMSP.member', 'Partner1MSP.member', 'Partner2MSP.member')"
  writers:
    type: Signature
    rule: "OR('IbnMSP.member', 'Partner1MSP.member', 'Partner2MSP.member')"
  admins:
    type: Signature  
    rule: "OR('IbnMSP.admin', 'Partner1MSP.admin', 'Partner2MSP.admin')"
EOF

    print_success "Channel configuration created"
    return 0
}

# Alternative: Create channel using peer commands
create_channel_via_peer() {
    print_info "Creating channel '$CHANNEL_NAME' via peer commands..."
    
    # Wait for orderer to be ready
    print_info "Waiting for orderer to be ready..."
    sleep 5
    
    # Create channel using peer channel create
    print_info "Creating channel using peer channel create..."
    docker exec fabric-admin peer channel create \
        -o $ORDERER_URL \
        -c $CHANNEL_NAME \
        -f $ARTIFACTS_PATH/${CHANNEL_NAME}.tx \
        --tls \
        --cafile $CRYPTO_PATH/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
        --outputBlock $ARTIFACTS_PATH/${CHANNEL_NAME}.block || true
    
    print_info "Channel creation command executed"
}

# Join peers to the channel
join_peers_to_channel() {
    print_info "Joining peers to channel '$CHANNEL_NAME'..."
    
    # Function to join a peer to channel
    join_peer() {
        local PEER_HOST=$1
        local PEER_PORT=$2
        local ORG_MSP=$3
        local ORG_DOMAIN=$4
        
        print_info "Joining $ORG_MSP peer ($PEER_HOST:$PEER_PORT) to channel..."
        
        # Copy channel block if exists
        if docker exec $ORG_DOMAIN test -f "$ARTIFACTS_PATH/${CHANNEL_NAME}.block"; then
            docker exec $ORG_DOMAIN peer channel join \
                -b $ARTIFACTS_PATH/${CHANNEL_NAME}.block \
                --tls \
                --cafile $CRYPTO_PATH/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem 2>/dev/null || true
        fi
    }
    
    # Join IbnMSP peer
    join_peer "peer0.ibn.ictu.edu.vn" "7051" "IbnMSP" "fabric-admin"
    
    # Join Partner1MSP peer  
    join_peer "peer0.partner1.ibn.ictu" "8051" "Partner1MSP" "cli"
    
    # Join Partner2MSP peer
    join_peer "peer0.partner2.ibn.ictu" "9051" "Partner2MSP" "cli"
    
    print_success "Peer join commands executed"
    
    # Verify channel exists
    print_info "Verifying channel creation..."
    docker exec fabric-admin peer channel list 2>/dev/null || true
}

# Update anchor peers
update_anchor_peers() {
    print_info "Updating anchor peers for channel '$CHANNEL_NAME'..."
    
    # Update IbnMSP anchor peer
    print_info "Updating IbnMSP anchor peer..."
    docker exec fabric-admin peer channel update \
        -o $ORDERER_URL \
        -c $CHANNEL_NAME \
        -f $ARTIFACTS_PATH/IbnMSPanchors_impl.tx \
        --tls \
        --cafile $CRYPTO_PATH/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem 2>/dev/null || true
    
    print_success "Anchor peer update completed"
}

# Verify channel creation
verify_channel() {
    print_info "Verifying channel '$CHANNEL_NAME' creation..."
    
    # Check if channel appears in peer channel list
    if docker exec fabric-admin peer channel list 2>/dev/null | grep -q "$CHANNEL_NAME"; then
        print_success "✅ Channel '$CHANNEL_NAME' successfully created and verified!"
        print_info "🌐 Channel name: $CHANNEL_NAME"
        print_info "📁 Artifacts location: $ARTIFACTS_PATH"
        print_info "🎯 Orderer: $ORDERER_URL"
        
        # List all channels
        print_info "All available channels:"
        docker exec fabric-admin peer channel list 2>/dev/null | grep -E "(CHANNEL|output)" || echo "No channels listed"
        
        return 0
    else
        print_error "❌ Channel '$CHANNEL_NAME' creation failed or peer cannot see it"
        return 1
    fi
}

# Main execution
main() {
    print_info "🏗️ Starting Fabric Channel Creation Process"
    echo "=================================="
    
    # Check prerequisites
    check_prerequisites
    
    # Generate artifacts
    generate_channel_artifacts
    
    # Create channel
    create_channel_via_peer
    
    # Join peers
    join_peers_to_channel
    
    # Update anchors
    update_anchor_peers
    
    # Sleep briefly
    sleep 3
    
    # Verify
    if verify_channel; then
        print_success "🎉 Channel '$CHANNEL_NAME' created successfully on Fabric network!"
        print_info "Next steps:"
        print_info "  1. Update backend to recognize this channel"
        print_info "  2. Configure channel policies if needed"
        print_info "  3. Deploy chaincode to the new channel"
        
        # Show channel info
        echo ""
        print_info "Channel Information:"
        echo "  Name: $CHANNEL_NAME"
        echo "  Network: $NETWORK_NAME"
        echo "  Orderer: $ORDERER_URL"
        echo "  Organizations: IbnMSP, Partner1MSP, Partner2MSP"
        echo "  Status: Created and Active"
    else
        print_error "❌ Channel creation failed"
        exit 1
    fi
}

# Show usage
if [ "$1" = "--help" ] || [ "$1" = "-h" ]; then
    echo "Usage: $0 [channel-name]"
    echo ""
    echo "Creates a real channel on the Fabric blockchain network."
    echo ""
    echo "Arguments:"
    echo "  channel-name    Name of the channel to create (default: new-channel-test)"
    echo ""
    echo "Examples:"
    echo "  $0"
    echo "  $0 my-new-channel"
    echo "  $0 project-alpha-channel"
    echo ""
    exit 0
fi

# Run main function
main "$@"
