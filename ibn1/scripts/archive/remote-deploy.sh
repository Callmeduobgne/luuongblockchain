#!/bin/bash

# 🚀 IBN Blockchain Network - Remote SSH Deployment Script
# ========================================================
# Deploy IBN blockchain network to remote Ubuntu server via SSH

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

print_header "IBN Blockchain Network - Remote SSH Deployment"
echo "=================================================="
print_info "Target: $REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR"
echo ""

# Step 1: Test SSH Connection
print_info "Step 1: Testing SSH connection..."
if ssh -o ConnectTimeout=10 "$REMOTE_USER@$REMOTE_HOST" "echo 'SSH connection successful'" &>/dev/null; then
    print_success "SSH connection successful"
else
    print_error "SSH connection failed!"
    print_info "Please ensure:"
    print_info "1. SSH server is running on $REMOTE_HOST"
    print_info "2. User '$REMOTE_USER' exists and has sudo privileges"
    print_info "3. SSH keys are configured or password authentication is enabled"
    exit 1
fi

# Step 2: Create remote directory
print_info "Step 2: Creating remote directory..."
ssh "$REMOTE_USER@$REMOTE_HOST" "mkdir -p $REMOTE_DIR"

# Step 3: Copy project files
print_info "Step 3: Copying project files to remote server..."
print_info "This may take a few minutes..."

# Copy main project files
rsync -avz --progress \
    --exclude='.git' \
    --exclude='node_modules' \
    --exclude='__pycache__' \
    --exclude='.venv' \
    --exclude='*.log' \
    --exclude='backups' \
    --exclude='crypto-config-cryptogen' \
    --exclude='channel-artifacts' \
    "$PROJECT_DIR/" "$REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR/"

print_success "Files copied successfully"

# Step 4: Install dependencies on remote server
print_info "Step 4: Installing dependencies on remote server..."
ssh "$REMOTE_USER@$REMOTE_HOST" "cd $REMOTE_DIR && chmod +x ubuntu-deploy.sh && ./ubuntu-deploy.sh"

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
print_info "User: $REMOTE_USER"
print_info "Directory: $REMOTE_DIR"
echo ""
print_info "Access points:"
print_info "• Frontend: http://$REMOTE_HOST:3000"
print_info "• Backend API: http://$REMOTE_HOST:5001"
print_info "• SSH Access: ssh $REMOTE_USER@$REMOTE_HOST"
echo ""
print_info "Management commands (run on remote server):"
print_info "• Check status: ./ibn.sh status"
print_info "• Stop network: ./ibn.sh stop"
print_info "• View logs: ./ibn.sh logs"
print_info "• Deploy chaincode: ./ibn.sh deploy"
echo ""
print_warning "Remember to configure firewall on remote server if needed!"
