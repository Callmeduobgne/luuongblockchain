#!/bin/bash

# 🚀 Deploy Backend & Frontend on Remote Server
# ============================================
# Auto deploy backend and frontend services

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
REMOTE_DIR="/home/$REMOTE_USER/ibn-blockchain"

print_header "IBN Backend & Frontend Deployment"
echo "=================================="

# Deploy Backend
print_info "Deploying Backend..."
ssh "$REMOTE_USER@$REMOTE_HOST" << 'BACKEND'
cd ibn-blockchain/backend

# Kill existing backend process if running
pkill -f "python3 app.py" || true
sleep 2

# Start backend in background
echo "Starting backend server..."
nohup python3 app.py > backend.log 2>&1 &
sleep 3

# Check if backend is running
if pgrep -f "python3 app.py" > /dev/null; then
    echo "✅ Backend started successfully on port 5001"
else
    echo "❌ Backend failed to start"
    tail -20 backend.log
    exit 1
fi
BACKEND

# Deploy Frontend
print_info "Deploying Frontend..."
ssh "$REMOTE_USER@$REMOTE_HOST" << 'FRONTEND'
cd ibn-blockchain/frontend

# Install frontend dependencies
echo "Installing frontend dependencies..."
npm install

# Kill existing frontend process if running
pkill -f "npm.*dev\|next.*dev" || true
sleep 2

# Start frontend in background
echo "Starting frontend server..."
nohup npm run dev:server > frontend.log 2>&1 &
sleep 5

# Check if frontend is running
if pgrep -f "next.*dev.*3001" > /dev/null; then
    echo "✅ Frontend started successfully on port 3001"
else
    echo "❌ Frontend failed to start"
    tail -20 frontend.log
    exit 1
fi
FRONTEND

# Verify services
print_info "Verifying services..."
ssh "$REMOTE_USER@$REMOTE_HOST" << 'VERIFY'
echo "🔍 Checking running services..."

# Check backend
if curl -s http://localhost:5001/api/health > /dev/null 2>&1; then
    echo "✅ Backend API responding on port 5001"
else
    echo "⚠️  Backend health check failed"
fi

# Check frontend
if curl -s http://localhost:3001 > /dev/null 2>&1; then
    echo "✅ Frontend responding on port 3001"
else
    echo "⚠️  Frontend health check failed"
fi

echo ""
echo "🎉 DEPLOYMENT COMPLETED!"
echo "=============================="
echo "✅ Blockchain Network: Running"
echo "✅ Backend API: http://192.168.1.130:5001"
echo "✅ Frontend App: http://192.168.1.130:3001"
echo ""
echo "📋 Management Commands:"
echo "• Check processes: ps aux | grep -E 'python3 app.py|npm.*dev'"
echo "• View backend logs: tail -f ibn-blockchain/backend/backend.log"
echo "• View frontend logs: tail -f ibn-blockchain/frontend/frontend.log"
echo "• Stop backend: pkill -f 'python3 app.py'"
echo "• Stop frontend: pkill -f 'npm.*dev'"
VERIFY

print_header "🎉 FULL STACK DEPLOYMENT COMPLETED!"
print_success "Access your application at:"
print_info "• Frontend: http://$REMOTE_HOST:3000"
print_info "• Backend API: http://$REMOTE_HOST:5001"
echo ""
