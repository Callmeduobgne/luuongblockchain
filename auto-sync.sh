#!/bin/bash

# 🚀 Auto Sync Script - Update All Changes to Server
# ==================================================
# Automatically sync all local changes to remote server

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
LOCAL_DIR="$(pwd)"

print_header "IBN Project - Auto Sync to Server"
echo "=================================="
print_info "Local: $LOCAL_DIR"
print_info "Remote: $REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR"
echo ""

# Function to sync specific directories
sync_directory() {
    local dir=$1
    local description=$2
    
    print_info "Syncing $description..."
    rsync -avz --progress \
        --exclude='node_modules' \
        --exclude='__pycache__' \
        --exclude='.next' \
        --exclude='.git' \
        --exclude='*.log' \
        --exclude='venv' \
        --exclude='build' \
        --exclude='dist' \
        "$LOCAL_DIR/$dir/" "$REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR/$dir/"
    
    if [ $? -eq 0 ]; then
        print_success "$description synced successfully"
    else
        print_error "Failed to sync $description"
        return 1
    fi
}

# Function to sync individual files
sync_file() {
    local file=$1
    local description=$2
    
    # Check if file exists before syncing
    if [ ! -f "$LOCAL_DIR/$file" ]; then
        print_warning "$description does not exist locally, skipping..."
        return 0
    fi
    
    print_info "Syncing $description..."
    scp "$LOCAL_DIR/$file" "$REMOTE_USER@$REMOTE_HOST:$REMOTE_DIR/$file"
    
    if [ $? -eq 0 ]; then
        print_success "$description synced successfully"
    else
        print_error "Failed to sync $description"
        return 1
    fi
}

# Test SSH connection
print_info "Testing SSH connection..."
if ssh -o ConnectTimeout=10 "$REMOTE_USER@$REMOTE_HOST" "echo 'SSH OK'" &>/dev/null; then
    print_success "SSH connection successful"
else
    print_error "SSH connection failed!"
    exit 1
fi

# Sync Frontend Changes
print_header "📱 Syncing Frontend Changes"
sync_directory "frontend/components" "Frontend Components"
sync_directory "frontend/config" "Frontend Configuration"
sync_directory "frontend/services" "Frontend Services"
sync_directory "frontend/contexts" "Frontend Contexts"
sync_directory "frontend/hooks" "Frontend Hooks"
sync_directory "frontend/utils" "Frontend Utils"
sync_directory "frontend/styles" "Frontend Styles"
sync_directory "frontend/app" "Frontend App Directory"

# Sync specific frontend files
sync_file "frontend/.env.local" "Frontend Environment (Local)"
sync_file "frontend/.env.production" "Frontend Environment (Production)"
sync_file "frontend/package.json" "Frontend Package Config"
sync_file "frontend/next.config.js" "Next.js Configuration"
sync_file "frontend/tailwind.config.js" "Tailwind Configuration"

# Sync Backend Changes
print_header "🔧 Syncing Backend Changes"
sync_directory "backend/routes" "Backend Routes"
sync_directory "backend/services" "Backend Services"
sync_directory "backend/models" "Backend Models"
sync_directory "backend/config" "Backend Configuration"
sync_directory "backend/utils" "Backend Utils"
sync_directory "backend/scripts" "Backend Scripts"

# Sync specific backend files
sync_file "backend/app.py" "Backend Main App"
sync_file "backend/requirements.txt" "Backend Dependencies"
sync_file "backend/.env.local" "Backend Environment (Local)"
sync_file "ssh-backend.env" "SSH Backend Environment File"

# Sync Project Root Files
print_header "📋 Syncing Project Root Files"
sync_file "ibn.sh" "Main Network Script"
sync_file "ubuntu-deploy.sh" "Ubuntu Deployment Script"
sync_file "remote-deploy.sh" "Remote Deployment Script"
sync_file "deploy-services.sh" "Services Deployment Script"
sync_file "manage-services.sh" "Service Management Script"
sync_file "README.md" "Project Documentation"

# Sync Configuration Files
print_header "⚙️ Syncing Configuration Files"
sync_directory "config" "Network Configuration"
sync_directory "ca-configs" "CA Configuration"
sync_directory "docs" "Documentation"

# Restart Services on Remote Server
print_header "🔄 Restarting Services on Server"
ssh "$REMOTE_USER@$REMOTE_HOST" << 'RESTART_SERVICES'
cd ibn-blockchain

# Make service manager executable
chmod +x manage-services.sh

# Setup backend environment if needed
echo "📋 Setting up backend environment..."
if [ -f "ssh-backend.env" ]; then
    cp ssh-backend.env backend/.env.local
    echo "✅ Backend environment copied from ssh-backend.env"
elif [ ! -f "backend/.env.local" ]; then
    echo "⚠️  No environment file found, using defaults"
fi

# Ensure virtual environment exists
if [ ! -d "backend/venv" ]; then
    echo "📦 Creating Python virtual environment..."
    cd backend
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
    cd ..
    echo "✅ Virtual environment created"
fi

# Use service manager to restart services
echo "🔄 Restarting services using service manager..."
./manage-services.sh restart

echo "🎉 All services restarted!"
echo "🌐 Frontend: http://192.168.1.130:3001"
echo "🔧 Backend: http://192.168.1.130:5001"
RESTART_SERVICES

print_header "🎉 SYNC COMPLETED!"
print_success "All changes have been synced to server"
print_info "Access your application:"
print_info "• Frontend: http://$REMOTE_HOST:3001"
print_info "• Backend: http://$REMOTE_HOST:5001"
echo ""
print_warning "Check service logs if needed:"
print_info "• Backend logs: tail -f ~/ibn-blockchain/backend/backend.log"
print_info "• Frontend logs: tail -f ~/ibn-blockchain/frontend/frontend.log"
