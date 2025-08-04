#!/bin/bash
echo "🧹 Preparing server for new deployment..."

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }

# Backup existing data
print_info "Creating backup..."
BACKUP_DIR="backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p $BACKUP_DIR
docker ps -a > $BACKUP_DIR/containers-before.txt 2>/dev/null || true
cp -r crypto-config* channel-artifacts* *.block *.tx $BACKUP_DIR/ 2>/dev/null || true
print_status "Backup created in $BACKUP_DIR"

# Stop problematic containers but keep CA servers
print_info "Stopping problematic containers..."
docker stop $(docker ps -q --filter "name=peer" --filter "name=orderer" --filter "name=cli") 2>/dev/null || true
docker rm $(docker ps -aq --filter "name=peer" --filter "name=orderer" --filter "name=cli") 2>/dev/null || true
print_status "Problematic containers removed"

# Clean up old crypto materials with issues
print_info "Cleaning problematic crypto materials..."
rm -rf crypto-config-cryptogen/peerOrganizations/*/peers/*/tls 2>/dev/null || true
find . -name "._*" -delete 2>/dev/null || true
print_status "Problematic crypto materials cleaned"

# Keep CA servers running
print_info "CA servers status:"
if docker ps | grep -q ca; then
    docker ps | grep ca
    print_status "CA servers preserved"
else
    print_warning "No CA servers running"
fi

# Clean docker system
print_info "Cleaning Docker system..."
docker system prune -f
print_status "Docker system cleaned"

print_status "🎯 Server prepared! Ready for new deployment."
print_info "Next steps:"
print_info "1. git pull origin main"
print_info "2. ./fix-server-issues.sh"
print_info "3. ./server-deploy.sh"
print_info "4. ./test-network.sh"
