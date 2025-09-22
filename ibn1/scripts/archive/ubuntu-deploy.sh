#!/bin/bash

# 🚀 IBN Blockchain Network - Ubuntu Server Auto-Deploy Script
# =============================================================
# Automated deployment script for Ubuntu 20.04+ servers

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

# Check if running as root
if [[ $EUID -eq 0 ]]; then
   print_error "This script should not be run as root"
   exit 1
fi

print_header "IBN Blockchain Network - Ubuntu Server Deployment"
echo "=================================================="

# Step 1: System Update
print_info "Step 1: Updating system packages..."
sudo apt update && sudo apt upgrade -y

# Step 2: Install Dependencies
print_info "Step 2: Installing dependencies..."
sudo apt install -y \
    curl \
    wget \
    git \
    unzip \
    build-essential \
    software-properties-common \
    apt-transport-https \
    ca-certificates \
    gnupg \
    lsb-release

# Step 3: Install Docker
print_info "Step 3: Installing Docker..."
if ! command -v docker &> /dev/null; then
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    sudo apt update
    sudo apt install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin
    
    # Add user to docker group
    sudo usermod -aG docker $USER
    print_success "Docker installed successfully"
else
    print_success "Docker already installed"
fi

# Step 4: Install Docker Compose
print_info "Step 4: Installing Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    sudo chmod +x /usr/local/bin/docker-compose
    print_success "Docker Compose installed successfully"
else
    print_success "Docker Compose already installed"
fi

# Step 5: Install Node.js and npm
print_info "Step 5: Installing Node.js..."
if ! command -v node &> /dev/null; then
    curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
    sudo apt install -y nodejs
    print_success "Node.js installed successfully"
else
    print_success "Node.js already installed"
fi

# Step 6: Install Python 3 and pip
print_info "Step 6: Installing Python..."
sudo apt install -y python3 python3-pip python3-venv
print_success "Python installed successfully"

# Step 7: Clone Repository (if not already cloned)
print_info "Step 7: Setting up IBN project..."
if [ ! -d "ibn1" ]; then
    print_info "Cloning IBN repository..."
    git clone https://github.com/Callmeduobgne/ibn1.git
    cd ibn1
else
    print_info "IBN repository already exists"
    cd ibn1
    git pull origin main
fi

# Step 8: Setup permissions
print_info "Step 8: Setting up permissions..."
chmod +x ibn.sh
chmod +x fabric-ibn-network/deployment-package/ibn-network.sh

# Step 9: Use production configuration
print_info "Step 9: Configuring for production..."
cp fabric-ibn-network/deployment-package/ibn-config-production.env fabric-ibn-network/deployment-package/ibn-config.env

# Step 10: Setup Python backend
print_info "Step 10: Setting up Python backend..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
deactivate
cd ..

# Step 11: Setup Node.js frontend
print_info "Step 11: Setting up Node.js frontend..."
cd frontend
npm install
npm run build
cd ..

# Step 12: Configure firewall
print_info "Step 12: Configuring firewall..."
sudo ufw --force enable
sudo ufw allow ssh
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 7050/tcp    # Orderer
sudo ufw allow 7051/tcp    # Ibn Peer
sudo ufw allow 8051/tcp    # Partner1 Peer
sudo ufw allow 9051/tcp    # Partner2 Peer
sudo ufw allow 5001/tcp    # Backend API
sudo ufw allow 3000/tcp    # Frontend
print_success "Firewall configured"

# Step 13: Create systemd services
print_info "Step 13: Creating systemd services..."

# IBN Blockchain Service
sudo tee /etc/systemd/system/ibn-blockchain.service > /dev/null <<EOF
[Unit]
Description=IBN Blockchain Network
After=docker.service
Requires=docker.service

[Service]
Type=forking
User=$USER
WorkingDirectory=$(pwd)
ExecStart=$(pwd)/ibn.sh start
ExecStop=$(pwd)/ibn.sh stop
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# IBN Backend Service
sudo tee /etc/systemd/system/ibn-backend.service > /dev/null <<EOF
[Unit]
Description=IBN Backend API
After=ibn-blockchain.service
Requires=ibn-blockchain.service

[Service]
Type=simple
User=$USER
WorkingDirectory=$(pwd)/backend
Environment=PATH=$(pwd)/backend/venv/bin
ExecStart=$(pwd)/backend/venv/bin/python app.py
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# IBN Frontend Service
sudo tee /etc/systemd/system/ibn-frontend.service > /dev/null <<EOF
[Unit]
Description=IBN Frontend Dashboard
After=ibn-backend.service
Requires=ibn-backend.service

[Service]
Type=simple
User=$USER
WorkingDirectory=$(pwd)/frontend
ExecStart=/usr/bin/npm start
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF

# Reload systemd
sudo systemctl daemon-reload
print_success "Systemd services created"

print_header "🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!"
echo ""
print_success "IBN Blockchain Network is ready for production!"
echo ""
print_info "Next steps:"
print_info "1. Logout and login again (for docker group changes)"
print_info "2. Start the blockchain network: ./ibn.sh start"
print_info "3. Check status: ./ibn.sh status"
print_info "4. Access frontend: http://localhost:3000"
print_info "5. Access backend API: http://localhost:5001"
echo ""
print_info "To enable auto-start services:"
print_info "sudo systemctl enable ibn-blockchain.service"
print_info "sudo systemctl enable ibn-backend.service"
print_info "sudo systemctl enable ibn-frontend.service"
echo ""
print_warning "Please logout and login again for docker group changes to take effect!"
