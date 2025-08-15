#!/bin/bash

# 🎯 IBN Blockchain Network - Git-based Remote Deployment
# ======================================================
# Deploy via git clone on remote server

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

REMOTE_USER="z"
REMOTE_HOST="192.168.1.130"
REPO_URL="https://github.com/Callmeduobgne/ibn1.git"
REMOTE_DIR="/home/$REMOTE_USER/ibn-blockchain"

print_header "IBN Blockchain Network - Git-based Deployment"
echo "=============================================="
print_info "Target: $REMOTE_USER@$REMOTE_HOST"
print_info "Repository: $REPO_URL"
echo ""

# Test SSH connection
print_info "Testing SSH connection..."
if ssh -o ConnectTimeout=10 "$REMOTE_USER@$REMOTE_HOST" "echo 'SSH OK'" &>/dev/null; then
    print_success "SSH connection successful"
else
    print_error "SSH connection failed!"
    exit 1
fi

# Deploy via Git
print_info "Deploying via Git clone..."
ssh "$REMOTE_USER@$REMOTE_HOST" << 'ENDSSH'
    # Remove existing directory if exists
    rm -rf ibn-blockchain

    # Clone repository
    git clone https://github.com/Callmeduobgne/ibn1.git ibn-blockchain
    cd ibn-blockchain

    # Make scripts executable
    chmod +x *.sh
    chmod +x fabric-ibn-network/bin/*

    # Install dependencies
    echo "🔧 Installing dependencies..."
    sudo ./ubuntu-deploy.sh

    # Deploy blockchain network
    echo "🚀 Starting blockchain network..."
    ./ibn.sh start

    echo "🎉 Deployment completed!"
    echo "Frontend: http://192.168.1.130:3000"
    echo "Backend: http://192.168.1.130:5001"
ENDSSH

print_success "Git-based deployment completed!"
