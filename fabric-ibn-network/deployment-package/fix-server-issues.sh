#!/bin/bash
echo "🔧 Fixing common server issues..."

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() { echo -e "${GREEN}✅ $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }

# Fix file permissions
print_info "Fixing file permissions..."
find . -name "*.sh" -exec chmod +x {} \;
print_status "File permissions fixed"

# Remove macOS hidden files
print_info "Removing macOS hidden files..."
find . -name "._*" -delete 2>/dev/null || true
find . -name ".DS_Store" -delete 2>/dev/null || true
print_status "Hidden files removed"

# Fix line endings (Unix format)
print_info "Fixing line endings..."
find . -name "*.sh" -exec dos2unix {} \; 2>/dev/null || true
find . -name "*.yml" -exec dos2unix {} \; 2>/dev/null || true
print_status "Line endings fixed"

# Fix docker-compose syntax
print_info "Fixing docker-compose syntax..."
sed -i 's/version: .*/version: "3.7"/g' docker-compose*.yml 2>/dev/null || true
print_status "Docker-compose syntax fixed"

# Ensure directories exist
print_info "Creating required directories..."
mkdir -p crypto-config-cryptogen
mkdir -p channel-artifacts-new
print_status "Directories created"

print_status "🎉 Server issues fixed!"
