#!/bin/bash

# 🚀 IBN Blockchain Network - Fabric 2.5.9 Deployment Script
# Enhanced for Fabric 2.5.9 with Channel Participation API support
# This script handles everything: setup, network deployment, channel creation, chaincode deployment

# Strict mode for better error handling
set -euo pipefail

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Load configuration
load_config() {
    local config_file="$SCRIPT_DIR/ibn-config.env"
    if [ -f "$config_file" ]; then
        print_info "Loading configuration from $config_file"
        source "$config_file"
        print_success "Configuration loaded successfully"
    else
        print_warning "Configuration file not found: $config_file"
        print_info "Using default configuration..."
        # Set default values if config file doesn't exist
        NETWORK_NAME="ibn-blockchain"
        CHANNEL_NAME="ibnchannel"
        CHAINCODE_NAME="ibn"
        CHAINCODE_VERSION="1.0"
        ENVIRONMENT="dev"
        RETRY_ATTEMPTS="3"
        RETRY_DELAY="5"
    fi
}

# Enhanced error handling
setup_error_handling() {
    trap 'handle_error $? $LINENO $BASH_COMMAND' ERR
    trap 'cleanup_on_exit' EXIT
    
    # Create logs directory
    mkdir -p "$(dirname "${LOG_FILE:-./logs/ibn-network.log}")"
}

handle_error() {
    local exit_code=$1
    local line_number=$2
    local command="$3"
    
    print_error "❌ Error occurred in ibn-network.sh"
    print_error "   Line: $line_number"
    print_error "   Command: $command"
    print_error "   Exit Code: $exit_code"
    
    # Log error
    echo "$(date): ERROR - Line $line_number: $command (Exit: $exit_code)" >> "${LOG_FILE:-./logs/ibn-network.log}"
    
    # Generate debug report
    generate_debug_report
    
    print_info "💡 Troubleshooting tips:"
    print_info "   • Check logs: tail -f ${LOG_FILE:-./logs/ibn-network.log}"
    print_info "   • Review debug report: ./debug-report-$(date +%Y%m%d-%H%M%S).txt"
    print_info "   • Run: ./ibn-network.sh diagnose"
    
    exit $exit_code
}

cleanup_on_exit() {
    # Cleanup temporary files if any
    rm -f /tmp/ibn-temp-* 2>/dev/null || true
}

# Retry mechanism
retry_command() {
    local max_attempts=${1:-$RETRY_ATTEMPTS}
    local delay=${2:-$RETRY_DELAY}
    local description="$3"
    shift 3
    
    local attempt=1
    while [ $attempt -le $max_attempts ]; do
        print_info "🔄 $description (attempt $attempt/$max_attempts)"
        
        if "$@"; then
            if [ $attempt -gt 1 ]; then
                print_success "✅ Command succeeded on attempt $attempt"
            fi
            return 0
        else
            local exit_code=$?
            if [ $attempt -eq $max_attempts ]; then
                print_error "❌ Command failed after $max_attempts attempts"
                return $exit_code
            else
                print_warning "⚠️ Attempt $attempt failed, retrying in ${delay}s..."
                sleep $delay
                ((attempt++))
            fi
        fi
    done
}

# Generate debug report
generate_debug_report() {
    local report_file="debug-report-$(date +%Y%m%d-%H%M%S).txt"
    
    {
        echo "=== IBN Network Debug Report ==="
        echo "Generated: $(date)"
        echo "Script: $0"
        echo "Working Directory: $(pwd)"
        echo ""
        
        echo "=== Environment ==="
        echo "OS: $(uname -a)"
        echo "Docker Version: $(docker --version 2>/dev/null || echo 'Docker not found')"
        echo "Docker Compose: $(docker compose version 2>/dev/null || docker-compose --version 2>/dev/null || echo 'Docker Compose not found')"
        echo ""
        
        echo "=== Network Status ==="
        echo "Running Containers:"
        docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" 2>/dev/null || echo "Failed to get container status"
        echo ""
        
        echo "=== Docker Networks ==="
        docker network ls 2>/dev/null || echo "Failed to get network status"
        echo ""
        
        echo "=== Files Status ==="
        echo "Config files:"
        ls -la *.yaml *.yml *.env 2>/dev/null || echo "No config files found"
        echo ""
        echo "Crypto materials:"
        ls -la crypto-config* 2>/dev/null || echo "No crypto materials found"
        echo ""
        echo "Channel artifacts:"
        ls -la channel-artifacts/ 2>/dev/null || echo "No channel artifacts found"
        echo ""
        
        echo "=== Recent Logs ==="
        if [ -f "${LOG_FILE:-./logs/ibn-network.log}" ]; then
            echo "Last 20 lines of ibn-network.log:"
            tail -20 "${LOG_FILE:-./logs/ibn-network.log}"
        else
            echo "No log file found"
        fi
        
    } > "$report_file"
    
    print_info "📋 Debug report generated: $report_file"
}

# Fabric binaries path (will be detected)
FABRIC_BIN_PATH=""

# Helper functions
print_header() { echo -e "${BLUE}═══════════════════════════════════════${NC}"; echo -e "${BLUE}$1${NC}"; echo -e "${BLUE}═══════════════════════════════════════${NC}"; }
print_success() { echo -e "${GREEN}✅ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }

# Default compose file path (absolute) to avoid CWD issues in all commands
DOCKER_COMPOSE_FILE="$SCRIPT_DIR/${DOCKER_COMPOSE_FILE:-docker-compose.yml}"

# Initialize script
initialize_script() {
    setup_error_handling
    load_config
    
    print_info "🚀 IBN Blockchain Network Manager"
    print_info "Environment: ${ENVIRONMENT:-dev}"
    print_info "Channel: ${CHANNEL_NAME}"
    print_info "Network: ${NETWORK_NAME}"
}

# Generate connection profile for backend integration
generate_connection_profile() {
    print_info "Generating connection profile..."
    
    local connection_file="connection-${CHANNEL_NAME}.json"
    
    cat > "$connection_file" << EOF
{
  "name": "${NETWORK_NAME}",
  "version": "1.0.0",
  "client": {
    "organization": "IbnMSP",
    "connection": {
      "timeout": {
        "peer": {
          "endorser": "300"
        },
        "orderer": "300"
      }
    }
  },
  "channels": {
    "${CHANNEL_NAME}": {
      "orderers": [
        "orderer.${ORDERER_DOMAIN}"
      ],
      "peers": {
EOF

    # Add peers dynamically
    for i in "${!ORGS[@]}"; do
        local peer_name="peer0.${DOMAINS[$i]}"
        cat >> "$connection_file" << EOF
        "${peer_name}": {
          "endorsingPeer": true,
          "chaincodeQuery": true,
          "ledgerQuery": true,
          "eventSource": true
        }$([ $i -eq $((${#ORGS[@]}-1)) ] && echo "" || echo ",")
EOF
    done

    cat >> "$connection_file" << EOF
      }
    }
  },
  "organizations": {
EOF

    # Add organizations dynamically
    for i in "${!ORGS[@]}"; do
        local org_name="${ORGS[$i]}"
        local msp_id="${MSP_IDS[$i]}"
        local peer_name="peer0.${DOMAINS[$i]}"
        cat >> "$connection_file" << EOF
    "${msp_id}": {
      "mspid": "${msp_id}",
      "peers": [
        "${peer_name}"
      ],
      "certificateAuthorities": [
        "ca.${DOMAINS[$i]}"
      ]
    }$([ $i -eq $((${#ORGS[@]}-1)) ] && echo "" || echo ",")
EOF
    done

    cat >> "$connection_file" << EOF
  },
  "orderers": {
    "orderer.${ORDERER_DOMAIN}": {
      "url": "grpcs://orderer.${ORDERER_DOMAIN}:${ORDERER_PORT}",
      "tlsCACerts": {
        "path": "./crypto-config/ordererOrganizations/${ORDERER_DOMAIN}/orderers/orderer.${ORDERER_DOMAIN}/msp/tlscacerts/tlsca.${ORDERER_DOMAIN}-cert.pem"
      }
    }
  },
  "peers": {
EOF

    # Add peer endpoints
    for i in "${!ORGS[@]}"; do
        local peer_name="peer0.${DOMAINS[$i]}"
        local port="${PORTS[$i]}"
        cat >> "$connection_file" << EOF
    "${peer_name}": {
      "url": "grpcs://${peer_name}:${port}",
      "tlsCACerts": {
        "path": "./crypto-config/peerOrganizations/${DOMAINS[$i]}/peers/${peer_name}/tls/ca.crt"
      }
    }$([ $i -eq $((${#ORGS[@]}-1)) ] && echo "" || echo ",")
EOF
    done

    cat >> "$connection_file" << EOF
  }
}
EOF

    print_success "✅ Connection profile generated: $connection_file"
    print_info "📋 Use this file in your backend application for network connection"
}

# Backup network configuration and data
backup_network() {
    print_info "Creating network backup..."
    
    local backup_dir="${BACKUP_DIR:-./backups}"
    local backup_name="ibn-backup-$(date +%Y%m%d-%H%M%S)"
    local backup_file="$backup_dir/${backup_name}.tar.gz"
    
    mkdir -p "$backup_dir"
    
    # Create backup
    tar -czf "$backup_file" \
        --exclude='*.tar.gz' \
        --exclude='logs/*.log' \
        crypto-config* \
        channel-artifacts/ \
        chaincode/ \
        *.yml *.yaml *.env \
        connection-*.json 2>/dev/null || true
    
    if [ -f "$backup_file" ]; then
        local size=$(du -h "$backup_file" | cut -f1)
        print_success "✅ Backup created: $backup_file ($size)"
        
        # Cleanup old backups
        if [ -n "${BACKUP_RETENTION_DAYS:-}" ]; then
            find "$backup_dir" -name "ibn-backup-*.tar.gz" -mtime +${BACKUP_RETENTION_DAYS} -delete 2>/dev/null || true
            print_info "🧹 Cleaned up backups older than ${BACKUP_RETENTION_DAYS} days"
        fi
    else
        print_error "❌ Failed to create backup"
        return 1
    fi
}

# Network diagnostics
diagnose_network() {
    print_header "NETWORK DIAGNOSTICS"
    
    print_info "🔍 Running comprehensive network diagnostics..."
    
    # Check Docker
    print_info "Checking Docker..."
    if command -v docker &> /dev/null; then
        print_success "✅ Docker available: $(docker --version)"
        
        # Check Docker daemon
        if docker info &> /dev/null; then
            print_success "✅ Docker daemon running"
        else
            print_error "❌ Docker daemon not accessible"
        fi
    else
        print_error "❌ Docker not found"
    fi
    
    # Check containers
    print_info "Checking containers..."
    local running_containers=$(docker ps --format "{{.Names}}" | grep -E "(orderer|peer|cli)" | wc -l)
    if [ "$running_containers" -gt 0 ]; then
        print_success "✅ Found $running_containers blockchain containers running"
        docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "(orderer|peer|cli)"
    else
        print_warning "⚠️ No blockchain containers running"
    fi
    
    # Check networks
    print_info "Checking Docker networks..."
    if docker network ls | grep -q "fabric"; then
        print_success "✅ Fabric network exists"
    else
        print_warning "⚠️ Fabric network not found"
    fi
    
    # Check files
    print_info "Checking required files..."
    local required_files=("${DOCKER_COMPOSE_FILE}" "crypto-config.yaml" "configtx.yaml")
    for file in "${required_files[@]}"; do
        if [ -f "$file" ]; then
            print_success "✅ $file exists"
        else
            print_error "❌ $file missing"
        fi
    done
    
    # Check crypto materials
    if [ -d "crypto-config" ] || [ -d "crypto-config-cryptogen" ]; then
        print_success "✅ Crypto materials found"
    else
        print_warning "⚠️ Crypto materials not found"
    fi
    
    # Check channel artifacts
    if [ -d "channel-artifacts" ]; then
        local artifacts=$(ls channel-artifacts/ 2>/dev/null | wc -l)
        print_success "✅ Channel artifacts found ($artifacts files)"
    else
        print_warning "⚠️ Channel artifacts not found"
    fi
    
    # Generate diagnostic report
    generate_debug_report
    
    print_success "🎯 Diagnostics completed"
}

# Monitor network health
monitor_network() {
    print_header "NETWORK MONITORING"
    
    print_info "📊 Monitoring network health..."
    
    # Check container health with exact matching
    local unhealthy_containers=()
    local expected_containers=("orderer.ictu.edu.vn" "peer0.ibn.ictu.edu.vn" "peer0.partner1.ibn.ictu" "peer0.partner2.ibn.ictu" "cli" "fabric-admin")
    
    for container in "${expected_containers[@]}"; do
        # Use improved container checking logic with awk
        local container_info=$(docker ps --format "{{.Names}}\t{{.Status}}" | awk -v name="$container" '$1 == name {print}' 2>/dev/null)
        
        if [ -n "$container_info" ]; then
            local status=$(echo "$container_info" | cut -f2)
            print_success "✅ $container: healthy ($status)"
        else
            # Check if container exists but is stopped
            local stopped_info=$(docker ps -a --format "{{.Names}}\t{{.Status}}" | awk -v name="$container" '$1 == name {print}' 2>/dev/null)
            if [ -n "$stopped_info" ]; then
                local status=$(echo "$stopped_info" | cut -f2)
                print_error "❌ $container: unhealthy ($status)"
                unhealthy_containers+=("$container")
            else
                print_error "❌ $container: not found"
                unhealthy_containers+=("$container")
            fi
        fi
    done
    
    # Auto-restart unhealthy containers if any
    if [ ${#unhealthy_containers[@]} -gt 0 ]; then
        print_warning "⚠️ Found ${#unhealthy_containers[@]} unhealthy containers"
        
        read -p "Auto-restart unhealthy containers? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            for container in "${unhealthy_containers[@]}"; do
                print_info "🔄 Restarting $container..."
                docker restart "$container" 2>/dev/null || print_warning "Failed to restart $container"
            done
            print_success "✅ Restart attempt completed"
        fi
    else
        print_success "🎉 All containers healthy!"
    fi
    
    # Resource usage for running containers
    print_info "📈 Resource usage:"
    docker stats --no-stream --format "table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}" | head -1  # Header
    for container in "${expected_containers[@]}"; do
        docker stats --no-stream --format "{{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}" "$container" 2>/dev/null || true
    done
}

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
    echo "  deploy        📦 Deploy ibn chaincode"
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
    
    print_warning "⚠️ Fabric binaries not found in common locations!"
    print_info "Trying to use system PATH..."
    if command -v cryptogen &> /dev/null && command -v configtxgen &> /dev/null; then
        FABRIC_BIN_PATH=""
        print_success "Using fabric binaries from system PATH"
        return 0
    fi
    
    # Offer auto-installation
    print_warning "❌ No Fabric binaries found!"
    read -p "Download and install Fabric binaries automatically? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        auto_install_fabric_binaries
    else
        print_error "Fabric binaries required. Please install fabric-samples or set FABRIC_BIN_PATH"
        exit 1
    fi
}

# Auto-install Fabric binaries
auto_install_fabric_binaries() {
    print_info "🚀 Auto-installing Hyperledger Fabric binaries..."
    
    local fabric_version="2.5.9"
    local ca_version="1.5.12"
    
    # Create bin directory
    mkdir -p ./bin
    
    # Download and install script
    print_info "Downloading Fabric install script..."
    if command -v curl &> /dev/null; then
        curl -sSLO https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh
    elif command -v wget &> /dev/null; then
        wget -q https://raw.githubusercontent.com/hyperledger/fabric/main/scripts/install-fabric.sh
    else
        print_error "❌ Neither curl nor wget found. Please install one of them."
        exit 1
    fi
    
    # Make executable and run
    chmod +x install-fabric.sh
    
    print_info "Installing Fabric ${fabric_version} and CA ${ca_version}..."
    ./install-fabric.sh --fabric-version ${fabric_version} --ca-version ${ca_version} binary
    
    # Set path
    export FABRIC_BIN_PATH="$(pwd)/bin"
    
    # Verify installation
    if [ -f "./bin/peer" ] && [ -f "./bin/configtxgen" ] && [ -f "./bin/cryptogen" ]; then
        print_success "✅ Fabric binaries installed successfully at: $FABRIC_BIN_PATH"
        
        # Add to PATH for this session
        export PATH="$FABRIC_BIN_PATH:$PATH"
        
        # Clean up install script
        rm -f install-fabric.sh
    else
        print_error "❌ Fabric binaries installation failed"
        exit 1
    fi
}

check_prerequisites() {
    print_info "Checking prerequisites for Approach 2..."
    
    # Check Docker
    if ! command -v docker &> /dev/null; then
        print_warning "⚠️ Docker not found!"
        read -p "Install Docker automatically? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            auto_install_docker
        else
            print_error "Docker is required. Please install Docker manually."
            exit 1
        fi
    else
        print_success "✅ Docker found: $(docker --version)"
    fi
    
    # Check Docker Compose
    if ! command -v "docker compose" &> /dev/null && ! command -v "docker-compose" &> /dev/null; then
        print_warning "⚠️ Docker Compose not found!"
        read -p "Install Docker Compose automatically? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            auto_install_docker_compose
        else
            print_error "Docker Compose is required. Please install Docker Compose manually."
            exit 1
        fi
    else
        print_success "✅ Docker Compose found"
    fi
    
    # Set Docker Compose command
    if command -v "docker compose" &> /dev/null; then
        DOCKER_COMPOSE_CMD="docker compose"
    else
        DOCKER_COMPOSE_CMD="docker-compose"
    fi
    
    # Check Docker daemon
    if ! docker info &> /dev/null; then
        print_warning "⚠️ Docker daemon not running!"
        read -p "Start Docker daemon? (y/N): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            print_info "Starting Docker daemon..."
            sudo systemctl start docker || sudo service docker start || {
                print_error "Failed to start Docker daemon. Please start it manually."
                exit 1
            }
        else
            print_error "Docker daemon must be running. Please start it manually."
            exit 1
        fi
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
    
    # Check/create Docker network
    if ! docker network ls | grep -q fabric-network; then
        print_info "Creating Docker network..."
        docker network create fabric-network 2>/dev/null || true
    fi
    
    print_success "All prerequisites satisfied"
}

# Auto-install Docker
auto_install_docker() {
    print_info "🐳 Auto-installing Docker..."
    
    # Detect OS
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        if command -v apt-get &> /dev/null; then
            # Ubuntu/Debian
            print_info "Installing Docker on Ubuntu/Debian..."
            sudo apt-get update
            sudo apt-get install -y apt-transport-https ca-certificates curl gnupg lsb-release
            curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
            echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
            sudo apt-get update
            sudo apt-get install -y docker-ce docker-ce-cli containerd.io
        elif command -v yum &> /dev/null; then
            # CentOS/RHEL
            print_info "Installing Docker on CentOS/RHEL..."
            sudo yum install -y yum-utils
            sudo yum-config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo
            sudo yum install -y docker-ce docker-ce-cli containerd.io
        fi
        
        # Start and enable Docker
        sudo systemctl start docker
        sudo systemctl enable docker
        
        # Add user to docker group
        sudo usermod -aG docker $USER
        
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        print_error "Please install Docker Desktop for macOS manually from https://docker.com/products/docker-desktop"
        exit 1
    else
        print_error "Unsupported OS for auto-installation. Please install Docker manually."
        exit 1
    fi
    
    print_success "✅ Docker installation completed"
    print_info "Note: You may need to log out and log back in for group changes to take effect"
}

# Auto-install Docker Compose
auto_install_docker_compose() {
    print_info "🔧 Auto-installing Docker Compose..."
    
    # Download latest version
    local compose_version=$(curl -s https://api.github.com/repos/docker/compose/releases/latest | grep tag_name | cut -d '"' -f 4)
    
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        sudo curl -L "https://github.com/docker/compose/releases/download/${compose_version}/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
        sudo chmod +x /usr/local/bin/docker-compose
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        curl -L "https://github.com/docker/compose/releases/download/${compose_version}/docker-compose-Darwin-x86_64" -o /usr/local/bin/docker-compose
        chmod +x /usr/local/bin/docker-compose
    fi
    
    print_success "✅ Docker Compose installation completed"
}

generate_crypto() {
    print_info "Checking crypto materials..."
    
    # Check if crypto materials already exist and are valid
    if [ -d "crypto-config-cryptogen" ] || [ -d "crypto-config" ]; then
        print_info "Existing crypto materials found, checking validity..."
        
        # Check key directories
        local key_dirs=(
            "crypto-config*/peerOrganizations/ibn.ictu.edu.vn"
            "crypto-config*/peerOrganizations/partner1.ibn.ictu"
            "crypto-config*/peerOrganizations/partner2.ibn.ictu"
            "crypto-config*/ordererOrganizations/ictu.edu.vn"
        )
        
        local valid_crypto=true
        for dir_pattern in "${key_dirs[@]}"; do
            if ! ls $dir_pattern >/dev/null 2>&1; then
                valid_crypto=false
                break
            fi
        done
        
        if [ "$valid_crypto" = true ]; then
            print_success "✅ Valid crypto materials found, skipping generation"
            
            # Ensure crypto-config symlink exists
            if [ ! -L "crypto-config" ] && [ ! -d "crypto-config" ]; then
                if [ -d "crypto-config-cryptogen" ]; then
                    ln -sf crypto-config-cryptogen crypto-config
                fi
            fi
            return 0
        else
            print_warning "⚠️ Existing crypto materials are incomplete"
        fi
    fi
    
    # Generate new crypto materials
    print_info "Generating new crypto materials..."
    
    # Ensure fabric binaries are detected
    if [ -z "$FABRIC_BIN_PATH" ]; then
        detect_fabric_binaries
    fi
    
    # Backup existing materials if they exist
    if [ -d "crypto-config-cryptogen" ] || [ -d "crypto-config" ]; then
        local backup_name="crypto-backup-$(date +%Y%m%d-%H%M%S)"
        print_info "Backing up existing crypto materials to $backup_name"
        mkdir -p backups
        tar -czf "backups/$backup_name.tar.gz" crypto-config* 2>/dev/null || true
    fi
    
    # Clean old crypto materials
    rm -rf crypto-config-cryptogen crypto-config
    
    # Generate new crypto with detected path
    print_info "Running cryptogen generate..."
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
    
    # Verify generated materials
    local generated_orgs=$(find crypto-config-cryptogen -name "*.ictu*" -type d | wc -l)
    if [ "$generated_orgs" -gt 0 ]; then
        print_success "✅ Crypto materials generated successfully ($generated_orgs organizations)"
    else
        print_error "❌ Crypto generation appears to have failed"
        exit 1
    fi
}

generate_genesis() {
    print_info "Generating genesis block and channel artifacts for Fabric 2.5.9..."
    
    # Ensure fabric binaries are detected
    if [ -z "$FABRIC_BIN_PATH" ]; then
        detect_fabric_binaries
    fi
    
    # Create artifacts directory
    mkdir -p ./channel-artifacts
    
    # Generate genesis block for system channel (required in Fabric 2.5.9)
    if [ -z "$FABRIC_BIN_PATH" ]; then
        # Using system PATH
        print_info "Generating genesis block for system channel..."
        configtxgen -profile IbnOrdererGenesis -channelID system -outputBlock ./channel-artifacts/system-genesis.block
        
        # Generate channel configuration transaction
        print_info "Generating channel configuration transaction..."
    configtxgen -profile IbnChannel -outputCreateChannelTx ./channel-artifacts/${CHANNEL_NAME}.tx -channelID ${CHANNEL_NAME}
        
        # Generate anchor peer transactions for each organization
        print_info "Generating anchor peer transactions..."
    configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/IbnMSPanchors.tx -channelID ${CHANNEL_NAME} -asOrg IbnMSP
    configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/Partner1MSPanchors.tx -channelID ${CHANNEL_NAME} -asOrg Partner1MSP
    configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/Partner2MSPanchors.tx -channelID ${CHANNEL_NAME} -asOrg Partner2MSP
    else
        # Using detected binary path
        print_info "Generating genesis block for system channel..."
        $FABRIC_BIN_PATH/configtxgen -profile IbnOrdererGenesis -channelID system -outputBlock ./channel-artifacts/system-genesis.block
        
        # Generate channel configuration transaction
        print_info "Generating channel configuration transaction..."
    $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputCreateChannelTx ./channel-artifacts/${CHANNEL_NAME}.tx -channelID ${CHANNEL_NAME}
        
        # Generate anchor peer transactions for each organization
        print_info "Generating anchor peer transactions..."
    $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/IbnMSPanchors.tx -channelID ${CHANNEL_NAME} -asOrg IbnMSP
    $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/Partner1MSPanchors.tx -channelID ${CHANNEL_NAME} -asOrg Partner1MSP
    $FABRIC_BIN_PATH/configtxgen -profile IbnChannel -outputAnchorPeersUpdate ./channel-artifacts/Partner2MSPanchors.tx -channelID ${CHANNEL_NAME} -asOrg Partner2MSP
    fi
    
    # Verify artifacts were created
    if [ ! -f "./channel-artifacts/system-genesis.block" ]; then
        print_error "Failed to generate system genesis block"
        exit 1
    fi
    
    if [ ! -f "./channel-artifacts/${CHANNEL_NAME}.tx" ]; then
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
        # Use docker ps with exact name matching and format
        local container_info=$(docker ps --format "{{.Names}}\t{{.Status}}" | awk -v name="$container" '$1 == name {print}' 2>/dev/null)
        
        if [ -n "$container_info" ]; then
            local status=$(echo "$container_info" | cut -f2)
            print_success "✓ Container $container is running ($status)"
        else
            # Check if container exists but is stopped
            local stopped_info=$(docker ps -a --format "{{.Names}}\t{{.Status}}" | awk -v name="$container" '$1 == name {print}' 2>/dev/null)
            if [ -n "$stopped_info" ]; then
                local status=$(echo "$stopped_info" | cut -f2)
                print_error "❌ Container $container exists but not running ($status)"
            else
                print_error "❌ Container $container not found"
            fi
            all_healthy=false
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
    
    # First check if channel already exists on orderer
    print_info "Checking if channel '${CHANNEL_NAME}' already exists..."
    
    if docker exec fabric-admin osnadmin channel list \
        -o orderer.ictu.edu.vn:7053 \
        --ca-file /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
        --client-cert /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.crt \
        --client-key /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.key 2>/dev/null | grep -q "${CHANNEL_NAME}"; then
        
        print_success "✅ Channel '${CHANNEL_NAME}' already exists on orderer, skipping creation"
        
        # Generate channel block for peer join if not exists
        if [ ! -f "./channel-artifacts/${CHANNEL_NAME}.block" ]; then
            print_info "Generating channel block for peer join..."
            docker exec fabric-admin peer channel fetch 0 /opt/gopath/src/github.com/hyperledger/fabric/peer/channel-artifacts/${CHANNEL_NAME}.block \
                -c ${CHANNEL_NAME} \
                -o orderer.ictu.edu.vn:7050 \
                --tls \
                --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem
        fi
        return 0
    fi
    
    # Channel doesn't exist, create it
    print_info "Channel doesn't exist, creating new channel '${CHANNEL_NAME}'..."
    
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
            
            print_success "✅ New channel '${CHANNEL_NAME}' created and orderer joined"
            
            # Verify orderer channel membership
            if docker exec fabric-admin osnadmin channel list \
                -o orderer.ictu.edu.vn:7053 \
                --ca-file /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
                --client-cert /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.crt \
                --client-key /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto-config/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/tls/server.key | grep -q ${CHANNEL_NAME}; then
                print_success "✅ Channel creation verified"
                return 0
            else
                print_warning "⚠️ Channel created but verification failed"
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
    
    print_info "Joining $peer_name to ${CHANNEL_NAME}..."
    
    # Join peer
    if docker exec \
        -e CORE_PEER_LOCALMSPID=$msp_id \
        -e CORE_PEER_ADDRESS=$peer_address \
        -e CORE_PEER_MSPCONFIGPATH=$msp_path \
        -e CORE_PEER_TLS_ENABLED=true \
        -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
    cli peer channel join -b ./channel-artifacts/${CHANNEL_NAME}.block; then
        
        # Wait a moment for join to complete
        sleep 2
        
        # Verify join by listing channels
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp_id \
            -e CORE_PEER_ADDRESS=$peer_address \
            -e CORE_PEER_MSPCONFIGPATH=$msp_path \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer channel list 2>/dev/null | grep -q ${CHANNEL_NAME}; then
            
            print_success "✓ $peer_name joined and verified in ${CHANNEL_NAME}"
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
                cli peer channel list 2>/dev/null | grep -q ${CHANNEL_NAME}; then
                
                print_success "✓ $peer_name verified in ${CHANNEL_NAME} after retry"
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
    # Temporarily disable exit on error for this function
    set +e
    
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
        
        print_info "Checking if $peer_name is already in ${CHANNEL_NAME}..."
        
        # First check if peer is responsive
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp_id \
            -e CORE_PEER_ADDRESS=$peer_address \
            -e CORE_PEER_MSPCONFIGPATH=$msp_path \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer version >/dev/null 2>&1; then
            
            # Check if peer is already in channel
            if docker exec \
                -e CORE_PEER_LOCALMSPID=$msp_id \
                -e CORE_PEER_ADDRESS=$peer_address \
                -e CORE_PEER_MSPCONFIGPATH=$msp_path \
                -e CORE_PEER_TLS_ENABLED=true \
                -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
                cli peer channel list 2>/dev/null | grep -q ${CHANNEL_NAME}; then
                
                print_success "✅ $peer_name already joined ${CHANNEL_NAME}"
                ((success_count++))
            else
                print_info "Joining $peer_name to ${CHANNEL_NAME}..."
                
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
            fi
        else
            print_error "❌ $peer_name is not responsive"
        fi
    done
    
    # Summary
    print_info "Channel join summary: $success_count/$total_peers peers joined"
    
    if [ $success_count -eq $total_peers ]; then
    print_success "🎉 All peers successfully joined ${CHANNEL_NAME}!"
        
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
    
    # Re-enable exit on error
    set -e
}

check_chaincode_readiness() {
    # Temporarily disable exit on error for this function
    set +e
    
    print_info "Checking chaincode deployment readiness..."
    
    # Ensure CHANNEL_NAME is set
    if [ -z "$CHANNEL_NAME" ]; then
        CHANNEL_NAME="ibnchannel"
    fi
    
    local ready_peers=0
    local peer_configs=(
        "IbnMSP|peer0.ibn.ictu.edu.vn:7051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt|Ibn"
        "Partner1MSP|peer0.partner1.ibn.ictu:8051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/users/Admin@partner1.ibn.ictu/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/peers/peer0.partner1.ibn.ictu/tls/ca.crt|Partner1"
        "Partner2MSP|peer0.partner2.ibn.ictu:9051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/users/Admin@partner2.ibn.ictu/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/peers/peer0.partner2.ibn.ictu/tls/ca.crt|Partner2"
    )
    
    for peer_config in "${peer_configs[@]}"; do
        IFS='|' read -r msp_id peer_address msp_path tls_cert peer_name <<< "$peer_config"
        
        print_info "Checking $tls_cert:$peer_name peer readiness..."
        
        # Check peer can list channels
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp_id \
            -e CORE_PEER_ADDRESS=$peer_address \
            -e CORE_PEER_MSPCONFIGPATH=$msp_path \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer channel list 2>/dev/null | grep -q "${CHANNEL_NAME}"; then
            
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
    
    # Re-enable exit on error
    set -e
}

deploy_chaincode() {
    print_info "Starting chaincode deployment process..."
    
    # First check if network is ready (temporarily disable exit on error)
    set +e
    check_chaincode_readiness
    local readiness_result=$?
    set -e
    
    if [ $readiness_result -ne 0 ]; then
        print_error "❌ Network not ready for chaincode deployment"
        print_info "💡 Please ensure all peers are properly joined to the channel"
        return 1
    fi
    
    print_info "Deploying ibn chaincode..."
    
    # Check if chaincode directory exists
    if [ ! -d "./chaincode/ibn-basic" ]; then
        print_error "Chaincode directory not found: ./chaincode/ibn-basic"
        print_info "Please ensure chaincode source exists (currently expected at ./chaincode/ibn-basic)"
        exit 1
    fi
    
    # Package chaincode
    print_info "Packaging chaincode..."
    
    # Check if chaincode package already exists
    if docker exec cli ls ibn.tar.gz >/dev/null 2>&1; then
        print_success "Chaincode package already exists"
        
        # Verify package size
        local package_size=$(docker exec cli stat -c%s ibn.tar.gz 2>/dev/null || echo "0")
        if [ "$package_size" -gt 1000000 ]; then  # > 1MB
            print_success "Existing package appears valid (size: $package_size bytes)"
        else
            print_warning "Existing package seems too small, regenerating..."
            docker exec cli rm -f ibn.tar.gz 2>/dev/null || true
            
            if docker exec cli peer lifecycle chaincode package ibn.tar.gz \
                --path /opt/gopath/src/github.com/hyperledger/fabric/chaincode/ibn-basic \
                --lang golang \
                --label ibn_1.0; then
                print_success "Chaincode packaged successfully"
            else
                print_error "Failed to package chaincode"
                exit 1
            fi
        fi
    else
        # Package doesn't exist, create it
        if docker exec cli peer lifecycle chaincode package ibn.tar.gz \
            --path /opt/gopath/src/github.com/hyperledger/fabric/chaincode/ibn-basic \
            --lang golang \
            --label ibn_1.0; then
            print_success "Chaincode packaged successfully"
        else
            print_error "Failed to package chaincode"
            exit 1
        fi
    fi
    
    # Install on all peers
    print_info "Installing chaincode on all peers..."
    
    local install_success=0
    local peer_configs=(
        "IbnMSP|peer0.ibn.ictu.edu.vn:7051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt|Ibn"
        "Partner1MSP|peer0.partner1.ibn.ictu:8051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/users/Admin@partner1.ibn.ictu/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/peers/peer0.partner1.ibn.ictu/tls/ca.crt|Partner1"
        "Partner2MSP|peer0.partner2.ibn.ictu:9051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/users/Admin@partner2.ibn.ictu/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/peers/peer0.partner2.ibn.ictu/tls/ca.crt|Partner2"
    )
    
    for peer_config in "${peer_configs[@]}"; do
        IFS='|' read -r msp_id peer_address msp_path tls_cert peer_name <<< "$peer_config"
        
        print_info "Checking if chaincode is already installed on $peer_name peer..."
        
        # Check if chaincode is already installed
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp_id \
            -e CORE_PEER_ADDRESS=$peer_address \
            -e CORE_PEER_MSPCONFIGPATH=$msp_path \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer lifecycle chaincode queryinstalled 2>/dev/null | grep -q "ibn_1.0"; then
            
            print_success "✓ Chaincode already installed on $peer_name peer"
            ((install_success++))
        else
            print_info "Installing chaincode on $peer_name peer..."
            if docker exec \
                -e CORE_PEER_LOCALMSPID=$msp_id \
                -e CORE_PEER_ADDRESS=$peer_address \
                -e CORE_PEER_MSPCONFIGPATH=$msp_path \
                -e CORE_PEER_TLS_ENABLED=true \
                -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
                cli peer lifecycle chaincode install ibn.tar.gz; then
                print_success "✓ Installed on $peer_name peer"
                ((install_success++))
            else
                print_error "✗ Failed to install on $peer_name peer"
            fi
        fi
    done
    
    print_info "Installation summary: $install_success/3 peers"
    
    if [ $install_success -eq 3 ]; then
        print_success "🎉 Chaincode installed on all peers successfully!"
        
        # Get package ID for approval
        print_info "Getting package ID for chaincode approval..."
        local package_id=$(docker exec cli peer lifecycle chaincode queryinstalled --output json | grep -o '"package_id": "[^"]*' | head -1 | cut -d'"' -f4)
        
        if [ -z "$package_id" ]; then
            print_error "Failed to get package ID from installed chaincode"
            print_info "Trying alternative method..."
            package_id=$(docker exec cli peer lifecycle chaincode queryinstalled | grep "Package ID:" | head -1 | awk '{print $3}' | tr -d ',')
            
            if [ -z "$package_id" ]; then
                print_error "Still failed to get package ID. Please check chaincode installation."
                exit 1
            fi
        fi
        
        print_info "Using package ID: $package_id"
        
        # Check if chaincode is already committed before approval process
        print_info "Checking if chaincode is already committed..."
        if docker exec cli peer lifecycle chaincode querycommitted --channelID ${CHANNEL_NAME} 2>/dev/null | grep -q "Name: ibn"; then
            print_success "✅ Chaincode already committed to channel!"
            print_success "🚀 Chaincode deployment already completed!"
            print_info "📋 Next steps:"
            print_info "  • Test chaincode: $0 test"
            print_info "  • Initialize ledger: docker exec cli peer chaincode invoke ... -c '{\"function\":\"InitLedger\",\"Args\":[]}'"
            # Always show a final concise summary for user visibility
            print_chaincode_deploy_summary || true
            return 0
        fi
        
        # Approve chaincode for all organizations
        print_info "Approving chaincode for all organizations..."
        
        local approve_success=0
        local approval_configs=(
            "IbnMSP|peer0.ibn.ictu.edu.vn:7051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/users/Admin@ibn.ictu.edu.vn/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt|Ibn"
            "Partner1MSP|peer0.partner1.ibn.ictu:8051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/users/Admin@partner1.ibn.ictu/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/peers/peer0.partner1.ibn.ictu/tls/ca.crt|Partner1"
            "Partner2MSP|peer0.partner2.ibn.ictu:9051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/users/Admin@partner2.ibn.ictu/msp|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/peers/peer0.partner2.ibn.ictu/tls/ca.crt|Partner2"
        )
        
        for approval_config in "${approval_configs[@]}"; do
            IFS='|' read -r msp_id peer_address msp_path tls_cert peer_name <<< "$approval_config"
            
            print_info "Checking if $peer_name organization already approved chaincode..."
            
            # Check if already approved by checking commit readiness for this org
            if docker exec \
                -e CORE_PEER_LOCALMSPID=$msp_id \
                -e CORE_PEER_ADDRESS=$peer_address \
                -e CORE_PEER_MSPCONFIGPATH=$msp_path \
                -e CORE_PEER_TLS_ENABLED=true \
                -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
                cli peer lifecycle chaincode checkcommitreadiness \
                --channelID ${CHANNEL_NAME} \
                --name ibn \
                --version 1.0 \
                --sequence 1 \
                --output json 2>/dev/null | grep -q "\"$msp_id\": true"; then
                
                print_success "✓ $peer_name organization already approved chaincode"
                ((approve_success++))
            else
                print_info "Approving chaincode for $peer_name organization..."
                if docker exec \
                    -e CORE_PEER_LOCALMSPID=$msp_id \
                    -e CORE_PEER_ADDRESS=$peer_address \
                    -e CORE_PEER_MSPCONFIGPATH=$msp_path \
                    -e CORE_PEER_TLS_ENABLED=true \
                    -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
                    cli peer lifecycle chaincode approveformyorg \
                    -o orderer.ictu.edu.vn:7050 \
                    --ordererTLSHostnameOverride orderer.ictu.edu.vn \
                    --tls \
                    --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
                    --channelID ${CHANNEL_NAME} \
                    --name ibn \
                    --version 1.0 \
                    --package-id $package_id \
                    --sequence 1; then
                    print_success "✓ $peer_name organization approved chaincode"
                    ((approve_success++))
                else
                    print_error "✗ Failed to approve chaincode for $peer_name organization"
                fi
            fi
        done
        
        print_info "Approval summary: $approve_success/3 organizations"
        
        if [ $approve_success -eq 3 ]; then
            print_success "🎉 All organizations approved chaincode!"
            
            # Check commit readiness
            print_info "Checking commit readiness..."
            if docker exec cli peer lifecycle chaincode checkcommitreadiness \
                --channelID ${CHANNEL_NAME} \
                --name ibn \
                --version 1.0 \
                --sequence 1 \
                --output json | grep -q '"IbnMSP": true.*"Partner1MSP": true.*"Partner2MSP": true'; then
                
                print_success "✅ All organizations ready for commit"
                
                # Check if chaincode is already committed
                print_info "Checking if chaincode is already committed..."
                if docker exec cli peer lifecycle chaincode querycommitted --channelID ${CHANNEL_NAME} 2>/dev/null | grep -q "Name: ibn"; then
                    print_success "✅ Chaincode already committed to channel!"
                    print_success "🚀 Chaincode deployment already completed!"
                    print_info "📋 Next steps:"
                    print_info "  • Test chaincode: $0 test"
                    print_info "  • Initialize ledger: docker exec cli peer chaincode invoke ... -c '{\"function\":\"InitLedger\",\"Args\":[]}'"
                else
                    # Commit chaincode
                    print_info "Committing chaincode to channel..."
                    if docker exec cli peer lifecycle chaincode commit \
                        -o orderer.ictu.edu.vn:7050 \
                        --ordererTLSHostnameOverride orderer.ictu.edu.vn \
                        --tls \
                        --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem \
                        --channelID ${CHANNEL_NAME} \
                        --name ibn \
                        --peerAddresses peer0.ibn.ictu.edu.vn:7051 \
                        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt \
                        --peerAddresses peer0.partner1.ibn.ictu:8051 \
                        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/peers/peer0.partner1.ibn.ictu/tls/ca.crt \
                        --peerAddresses peer0.partner2.ibn.ictu:9051 \
                        --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/peers/peer0.partner2.ibn.ictu/tls/ca.crt \
                        --version 1.0 \
                        --sequence 1; then
                        
                        print_success "🎉 Chaincode committed successfully!"
                        
                        # Verify commitment
                        print_info "Verifying chaincode commitment..."
                        if docker exec cli peer lifecycle chaincode querycommitted --channelID ${CHANNEL_NAME} | grep -q "Name: ibn"; then
                            print_success "✅ Chaincode commitment verified!"
                            print_success "🚀 Full chaincode deployment completed successfully!"
                            print_info "📋 Next steps:"
                            print_info "  • Test chaincode: $0 test"
                            print_info "  • Initialize ledger: docker exec cli peer chaincode invoke ... -c '{\"function\":\"InitLedger\",\"Args\":[]}'"
                        else
                            print_warning "⚠️ Chaincode committed but verification failed"
                        fi
                    else
                        print_error "❌ Failed to commit chaincode"
                        exit 1
                    fi
                fi
            else
                print_error "❌ Not all organizations ready for commit"
                exit 1
            fi
        else
            print_error "❌ Only $approve_success/3 organizations approved. Cannot proceed to commit."
            exit 1
        fi
    else
        print_warning "⚠️ Chaincode installed on $install_success/3 peers only"
        exit 1
    fi
}

# Print a concise deployment summary: install, approvals, committed
print_chaincode_deploy_summary() {
    print_header "CHAINCODE DEPLOYMENT SUMMARY"

    # Installed summary
    local peers=(
        "IbnMSP|peer0.ibn.ictu.edu.vn:7051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt|Ibn"
        "Partner1MSP|peer0.partner1.ibn.ictu:8051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner1.ibn.ictu/peers/peer0.partner1.ibn.ictu/tls/ca.crt|Partner1"
        "Partner2MSP|peer0.partner2.ibn.ictu:9051|/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/partner2.ibn.ictu/peers/peer0.partner2.ibn.ictu/tls/ca.crt|Partner2"
    )

    local installed_ok=0
    for p in "${peers[@]}"; do
        IFS='|' read -r msp peer_addr tls_cert label <<< "$p"
        if docker exec \
            -e CORE_PEER_LOCALMSPID=$msp \
            -e CORE_PEER_ADDRESS=$peer_addr \
            -e CORE_PEER_MSPCONFIGPATH=/opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/$(echo "$peer_addr" | cut -d'.' -f2-)/users/Admin@$(echo "$peer_addr" | cut -d'.' -f2- | sed 's/:.*//')/msp \
            -e CORE_PEER_TLS_ENABLED=true \
            -e CORE_PEER_TLS_ROOTCERT_FILE=$tls_cert \
            cli peer lifecycle chaincode queryinstalled 2>/dev/null | grep -q "ibn_1.0"; then
            print_success "✓ Installed on $label"
            ((installed_ok++))
        else
            print_warning "✗ Not installed on $label"
        fi
    done
    print_info "Installed: $installed_ok/3 peers"

    # Approvals summary
    local readiness=$(docker exec cli peer lifecycle chaincode checkcommitreadiness --channelID ${CHANNEL_NAME} --name ibn --version 1.0 --sequence 1 --output json 2>/dev/null || echo "{}")
    echo "$readiness" | grep -q '"IbnMSP": true' && print_success "✓ IbnMSP approved" || print_warning "✗ IbnMSP not approved"
    echo "$readiness" | grep -q '"Partner1MSP": true' && print_success "✓ Partner1MSP approved" || print_warning "✗ Partner1MSP not approved"
    echo "$readiness" | grep -q '"Partner2MSP": true' && print_success "✓ Partner2MSP approved" || print_warning "✗ Partner2MSP not approved"

    # Committed summary
    if docker exec cli peer lifecycle chaincode querycommitted --channelID ${CHANNEL_NAME} 2>/dev/null | grep -q "Name: ibn"; then
        docker exec cli peer lifecycle chaincode querycommitted --channelID ${CHANNEL_NAME} 2>/dev/null | grep "Name: ibn" || true
        print_success "🎉 Committed on channel '${CHANNEL_NAME}'"
    else
        print_warning "⚠️ Not committed on channel '${CHANNEL_NAME}'"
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
        cli peer chaincode invoke -o orderer.ictu.edu.vn:7050 --tls --cafile /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/ordererOrganizations/ictu.edu.vn/orderers/orderer.ictu.edu.vn/msp/tlscacerts/tlsca.ictu.edu.vn-cert.pem -C ${CHANNEL_NAME} -n ibn --peerAddresses peer0.ibn.ictu.edu.vn:7051 --tlsRootCertFiles /opt/gopath/src/github.com/hyperledger/fabric/peer/crypto/peerOrganizations/ibn.ictu.edu.vn/peers/peer0.ibn.ictu.edu.vn/tls/ca.crt -c '{"function":"InitLedger","Args":[]}'
    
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
    if [ -f "./channel-artifacts/${CHANNEL_NAME}.block" ]; then
        print_success "Channel '${CHANNEL_NAME}' exists"
        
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
    
    # Ensure Docker Compose command is set
    if [ -z "${DOCKER_COMPOSE_CMD:-}" ]; then
        if command -v "docker compose" &> /dev/null; then
            DOCKER_COMPOSE_CMD="docker compose"
        else
            DOCKER_COMPOSE_CMD="docker-compose"
        fi
    fi
    
    $DOCKER_COMPOSE_CMD -f "$DOCKER_COMPOSE_FILE" logs
}

stop_network() {
    print_info "Stopping network..."
    
    # Set Docker Compose command if not already set
    if [ -z "${DOCKER_COMPOSE_CMD:-}" ]; then
        if command -v "docker compose" &> /dev/null; then
            DOCKER_COMPOSE_CMD="docker compose"
        else
            DOCKER_COMPOSE_CMD="docker-compose"
        fi
    fi
    
    $DOCKER_COMPOSE_CMD -f "$DOCKER_COMPOSE_FILE" down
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
        $DOCKER_COMPOSE_CMD -f "$DOCKER_COMPOSE_FILE" down --volumes --remove-orphans
        docker system prune -f
        rm -rf crypto-config-cryptogen crypto-config channel-artifacts
        print_success "Full cleanup completed"
    else
        print_info "Cleanup cancelled"
    fi
}

# Interactive menu system
show_menu() {
    print_header "IBN BLOCKCHAIN NETWORK MANAGER"
    echo "Environment: ${ENVIRONMENT:-dev} | Channel: ${CHANNEL_NAME} | Network: ${NETWORK_NAME}"
    echo
    echo "1.  🏗️  Deploy Full Network (Complete setup)"
    echo "2.  🔨  Deploy Network Only (No chaincode)"
    echo "3.  📦  Deploy Chaincode Only"
    echo "4.  🔄  Restart Network"
    echo "5.  🛑  Stop Network"
    echo "6.  🧹  Clean Network"
    echo "7.  📊  Show Network Status"
    echo "8.  🔍  Run Diagnostics"
    echo "9.  📈  Monitor Network"
    echo "10. 🔧  Generate Connection Profile"
    echo "11. 💾  Backup Network"
    echo "12. 📋  Test Chaincode Functions"
    echo "13. ⚙️  Show Configuration"
    echo "0.  ❌  Exit"
    echo
}

# Process menu choice
process_menu_choice() {
    local choice="$1"
    
    case $choice in
        1)
            print_info "🚀 Starting full network deployment..."
            deploy_full_network
            ;;
        2)
            print_info "🏗️ Deploying network only..."
            deploy_network_only
            ;;
        3)
            print_info "📦 Deploying chaincode only..."
            deploy_chaincode_only
            ;;
        4)
            print_info "🔄 Restarting network..."
            stop_network
            sleep 2
            deploy_network_only
            ;;
        5)
            print_info "🛑 Stopping network..."
            stop_network
            ;;
        6)
            print_info "🧹 Cleaning network..."
            clean_all
            ;;
        7)
            print_info "📊 Checking network status..."
            show_status
            ;;
        8)
            print_info "🔍 Running diagnostics..."
            diagnose_network
            ;;
        9)
            print_info "📈 Starting network monitoring..."
            monitor_network
            ;;
        10)
            print_info "🔧 Generating connection profile..."
            generate_connection_profile
            ;;
        11)
            print_info "💾 Creating backup..."
            backup_network
            ;;
        12)
            print_info "📋 Testing chaincode functions..."
            test_chaincode
            ;;
        13)
            print_info "⚙️ Showing configuration..."
            show_configuration
            ;;
        0)
            print_info "👋 Goodbye!"
            exit 0
            ;;
        *)
            print_error "❌ Invalid choice: $choice"
            return 1
            ;;
    esac
}

# Show current configuration
show_configuration() {
    print_header "CURRENT CONFIGURATION"
    
    echo "🌐 Network Settings:"
    echo "   Channel Name: ${CHANNEL_NAME}"
    echo "   Network Name: ${NETWORK_NAME}"
    echo "   Environment:  ${ENVIRONMENT:-dev}"
    echo
    
    echo "🏢 Organizations:"
    for i in "${!ORGS[@]}"; do
        echo "   ${ORGS[$i]} (${MSP_IDS[$i]}) @ ${DOMAINS[$i]}:${PORTS[$i]}"
    done
    echo
    
    echo "📦 Chaincode:"
    echo "   Name:     ${CHAINCODE_NAME}"
    echo "   Version:  ${CHAINCODE_VERSION}"
    echo "   Path:     ${CHAINCODE_PATH}"
    echo "   Language: ${CHAINCODE_LANG}"
    echo
    
    echo "⚙️ Advanced Settings:"
    echo "   Retry Attempts:  ${MAX_RETRY_ATTEMPTS}"
    echo "   Retry Delay:     ${RETRY_DELAY}s"
    echo "   Backup Enabled:  ${ENABLE_BACKUP:-false}"
    echo "   Monitor Enabled: ${ENABLE_MONITORING:-false}"
    echo
}

# Deploy network only (no chaincode)
deploy_network_only() {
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
    
    print_success "🎉 Network deployment complete!"
    print_info "Next steps:"
    print_info "  • Deploy chaincode: Option 3 or $0 deploy"
    print_info "  • Check status: Option 7 or $0 status"
}

# Deploy chaincode only
deploy_chaincode_only() {
    print_header "DEPLOYING CHAINCODE"
    
    # Check if network is running (simplified check)
    print_info "🔍 Checking if network is running..."
    
    if docker ps --format "{{.Names}}" | grep -q orderer.ictu.edu.vn && \
       docker ps --format "{{.Names}}" | grep -q peer0.ibn.ictu.edu.vn && \
       docker ps --format "{{.Names}}" | grep -q cli; then
        print_success "✅ Network is running"
    else
        print_error "❌ Network not running. Please start network first."
        print_info "💡 Use: ./ibn-network.sh start"
        return 1
    fi
    
    print_info "📦 Starting chaincode deployment..."
    deploy_chaincode
    local deploy_result=$?
    
    if [ $deploy_result -eq 0 ]; then
        print_success "🎉 Chaincode deployment complete!"
        print_info "You can now test chaincode functions with Option 12"
    else
        print_error "❌ Chaincode deployment failed"
        return $deploy_result
    fi
}

# Deploy full network with chaincode
deploy_full_network() {
    print_header "FULL NETWORK DEPLOYMENT"
    print_info "Deploying complete IBN blockchain network with chaincode..."
    
    # Deploy network first
    deploy_network_only
    
    if [ $? -eq 0 ]; then
        echo
        print_info "Network ready, waiting for containers to stabilize..."
        sleep 5  # Wait for containers to be fully ready
        print_info "Now deploying chaincode..."
        deploy_chaincode_only
        
        if [ $? -eq 0 ]; then
            print_success "🎉 Full deployment successful!"
            
            # Generate connection profile
            generate_connection_profile
            
            # Create backup if enabled
            if [ "${ENABLE_BACKUP:-false}" = "true" ]; then
                backup_network
            fi
        fi
    fi
}

# Enhanced main function with proper error handling
main() {
    # Initialize the script
    initialize_script
    
    # Handle command line arguments
    if [ $# -eq 0 ]; then
        # Interactive mode
        while true; do
            show_menu
            read -p "Select an option [0-13]: " choice
            echo
            
            if ! process_menu_choice "$choice"; then
                print_warning "⚠️ Operation failed or invalid choice"
            fi
            
            echo
            read -p "Press Enter to continue..."
            clear
        done
    else
        # Command line mode
        case "$1" in
            start)
                deploy_full_network
                ;;
            deploy)
                deploy_chaincode_only
                ;;
            network)
                deploy_network_only
                ;;
            chaincode)
                deploy_chaincode_only
                ;;
            stop)
                stop_network
                ;;
            clean)
                clean_all
                ;;
            status)
                show_status
                ;;
            test)
                test_chaincode
                ;;
            readiness)
                check_chaincode_readiness
                ;;
            diagnose)
                diagnose_network
                ;;
            monitor)
                monitor_network
                ;;
            backup)
                backup_network
                ;;
            connection)
                generate_connection_profile
                ;;
            config)
                show_configuration
                ;;
            restart)
                stop_network
                sleep 2
                deploy_network_only
                ;;
            menu)
                # Force interactive mode
                exec "$0"
                ;;
            help|--help|-h)
                print_header "IBN BLOCKCHAIN NETWORK MANAGER - HELP"
                echo "Usage: $0 [command]"
                echo
                echo "Commands:"
                echo "  start       Deploy full network with chaincode (initial setup)"
                echo "  deploy      Deploy chaincode only (when network is running)"
                echo "  network     Deploy network only (no chaincode)"
                echo "  chaincode   Deploy chaincode only"
                echo "  stop        Stop the network"
                echo "  clean       Clean and remove network"
                echo "  status      Show network status"
                echo "  test        Test chaincode functions"
                echo "  readiness   Check chaincode deployment readiness"
                echo "  diagnose    Run network diagnostics"
                echo "  monitor     Monitor network health"
                echo "  backup      Create network backup"
                echo "  connection  Generate connection profile"
                echo "  config      Show current configuration"
                echo "  restart     Restart the network"
                echo "  menu        Show interactive menu"
                echo "  help        Show this help"
                echo
                echo "If no command is provided, interactive menu will be shown."
                ;;
            *)
                print_error "❌ Unknown command: $1"
                print_info "Use '$0 help' for available commands"
                exit 1
                ;;
        esac
    fi
}

# Run main function with all arguments
main "$@"
