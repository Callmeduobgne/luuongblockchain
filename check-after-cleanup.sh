#!/bin/bash
echo "🔍 Checking IBN project integrity after cleanup"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_ok() { echo -e "${GREEN}✅ $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }

echo "=== 1. BLOCKCHAIN CORE FILES ==="
# Kiểm tra chaincode ibn-basic.go
if [ -f "fabric-ibn-network/chaincode/ibn-basic/ibn-basic.go" ]; then
    SIZE=$(stat -c%s "fabric-ibn-network/chaincode/ibn-basic/ibn-basic.go")
    print_ok "Chaincode ibn-basic.go exists ($SIZE bytes)"
    echo "Functions in chaincode:"
    grep -n "func " fabric-ibn-network/chaincode/ibn-basic/ibn-basic.go | head -5
else
    print_error "Chaincode ibn-basic.go MISSING!"
fi

# Kiểm tra docker-compose files
echo ""
print_info "Docker-compose files:"
ls -la fabric-ibn-network/deployment-package/docker-compose*.yml 2>/dev/null || print_error "No docker-compose files found"

# Kiểm tra crypto materials
echo ""
if [ -d "fabric-ibn-network/deployment-package/crypto-config-cryptogen" ]; then
    print_ok "Crypto materials exist"
    ls -la fabric-ibn-network/deployment-package/crypto-config-cryptogen/ | head -3
else
    print_error "Crypto materials MISSING!"
fi

echo ""
echo "=== 2. FRONTEND FILES ==="
# Kiểm tra frontend structure
if [ -f "frontend/next.config.js" ]; then
    print_ok "Frontend next.config.js exists"
    echo "Config content:"
    head -5 frontend/next.config.js
else
    print_error "Frontend next.config.js MISSING!"
fi

# Kiểm tra frontend package.json
if [ -f "frontend/package.json" ]; then
    print_ok "Frontend package.json exists"
    echo "Dependencies can be installed with: npm install"
else
    print_error "Frontend package.json MISSING!"
fi

echo ""
echo "=== 3. DEPLOYMENT SCRIPTS ==="
# Kiểm tra server deployment scripts
SCRIPTS=("server-deploy.sh" "fix-server-issues.sh" "test-network.sh" "prepare-server.sh")
for script in "${SCRIPTS[@]}"; do
    if [ -f "fabric-ibn-network/deployment-package/$script" ]; then
        print_ok "Script $script exists"
    else
        print_warning "Script $script missing (can be recreated)"
    fi
done

echo ""
echo "=== 4. REMOVED FILES CHECK ==="
# Kiểm tra files đã xóa (should not exist)
REMOVED_FILES=("ibn-ubuntu-deploy" "fabric-samples" "frontend/node_modules")
for file in "${REMOVED_FILES[@]}"; do
    if [ -e "$file" ]; then
        print_warning "$file still exists (should be removed)"
    else
        print_ok "$file properly removed"
    fi
done

echo ""
echo "=== 5. DOCKER ENVIRONMENT ==="
# Kiểm tra Docker
if command -v docker &> /dev/null; then
    print_ok "Docker is available"
    echo "Docker version: $(docker --version)"
    
    # Kiểm tra containers đang chạy
    RUNNING=$(docker ps --format "table {{.Names}}\t{{.Status}}" | wc -l)
    if [ $RUNNING -gt 1 ]; then
        print_ok "Docker containers running: $((RUNNING-1))"
        docker ps --format "table {{.Names}}\t{{.Status}}"
    else
        print_info "No Docker containers currently running"
    fi
else
    print_error "Docker not available"
fi

echo ""
echo "=== 6. NETWORK CONNECTIVITY ==="
# Test network ports
if command -v nc &> /dev/null; then
    echo "Testing blockchain ports:"
    nc -zv localhost 7050 2>/dev/null && print_ok "Port 7050 (orderer) available" || print_info "Port 7050 not in use"
    nc -zv localhost 7051 2>/dev/null && print_ok "Port 7051 (peer) available" || print_info "Port 7051 not in use"
else
    print_info "netcat not available for port testing"
fi

echo ""
echo "=== 7. DISK SPACE AFTER CLEANUP ==="
echo "Project size:"
du -sh . 2>/dev/null || echo "Cannot calculate size"

echo "Available disk space:"
df -h . | tail -1

echo ""
echo "=== 8. GIT STATUS ==="
if [ -d ".git" ]; then
    print_ok "Git repository detected"
    echo "Current branch: $(git branch --show-current 2>/dev/null || echo 'unknown')"
    echo "Last commit: $(git log -1 --oneline 2>/dev/null || echo 'no commits')"
    
    # Check if there are uncommitted changes
    if git diff-index --quiet HEAD -- 2>/dev/null; then
        print_ok "Working directory clean"
    else
        print_warning "Uncommitted changes detected"
        git status --porcelain | head -5
    fi
else
    print_error "Not a git repository"
fi

echo ""
echo "🎯 SUMMARY:"
echo "✅ Essential blockchain files: $([ -f "fabric-ibn-network/chaincode/ibn-basic/ibn-basic.go" ] && echo "OK" || echo "MISSING")"
echo "✅ Frontend configuration: $([ -f "frontend/next.config.js" ] && echo "OK" || echo "MISSING")"
echo "✅ Docker environment: $(command -v docker &> /dev/null && echo "OK" || echo "MISSING")"
echo "✅ Project cleanup: $([ ! -d "fabric-samples" ] && echo "OK" || echo "INCOMPLETE")"

echo ""
print_ok "🎉 Project integrity check completed!"
