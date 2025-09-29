#!/bin/bash

# 🚀 IBN Blockchain Network - Remote SSH Deployment (Fixed for Sudo)
# =================================================================
# Deploy IBN blockchain network to remote Ubuntu server via SSH with sudo password handling

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
print_success() { echo -e "${GREEN}✅ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }
print_header() { echo -e "${BLUE}🚀 $1${NC}"; }

# Configuration
REMOTE_USER="z"
REMOTE_HOST="192.168.1.130"
REMOTE_DIR="/home/$REMOTE_USER/ibn-blockchain"
PROJECT_DIR="$(pwd)"

print_header "IBN Blockchain Network - Remote SSH Deployment (Fixed)"
echo "======================================================="
print_info "Target: $REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR"
echo ""

# Files are already copied, so we continue from Step 4
print_info "Files already copied. Continuing with deployment..."

# Get sudo password
echo -n "Enter sudo password for $REMOTE_USER@$REMOTE_HOST: "
read -s SUDO_PASS
echo ""

# Step 4: Install dependencies on remote server with password
print_info "Step 4: Installing dependencies on remote server..."
ssh -t "$REMOTE_USER@$REMOTE_HOST" << ENDSSH
cd $REMOTE_DIR
echo '$SUDO_PASS' | sudo -S apt update
echo '$SUDO_PASS' | sudo -S apt install -y docker.io docker-compose git curl wget
echo '$SUDO_PASS' | sudo -S usermod -aG docker $REMOTE_USER
echo '$SUDO_PASS' | sudo -S systemctl enable docker
echo '$SUDO_PASS' | sudo -S systemctl start docker

# Install Node.js and Python
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
echo '$SUDO_PASS' | sudo -S apt install -y nodejs python3 python3-pip

# Make scripts executable
chmod +x *.sh
find . -name "*.sh" -exec chmod +x {} \;

echo "Dependencies installed successfully!"
ENDSSH

# Step 5: Deploy blockchain network
print_info "Step 5: Deploying blockchain network..."
ssh "$REMOTE_USER@$REMOTE_HOST" "cd $REMOTE_DIR && ./ibn.sh start"

# Step 6: Verify deployment
print_info "Step 6: Verifying deployment..."
ssh "$REMOTE_USER@$REMOTE_HOST" "cd $REMOTE_DIR && ./ibn.sh status"

print_header "🎉 REMOTE DEPLOYMENT COMPLETED!"
echo ""
print_success "IBN Blockchain Network deployed successfully!"
print_info "Server: $REMOTE_HOST"
print_info "Directory: $REMOTE_DIR"
echo ""
print_info "Access points:"
print_info "• Frontend: http://$REMOTE_HOST:3000"
print_info "• Backend API: http://$REMOTE_HOST:5001"
print_info "• SSH Access: ssh $REMOTE_USER@$REMOTE_HOST"
echo ""
print_warning "Remember to logout and login again to apply docker group changes!"
