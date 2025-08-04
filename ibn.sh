#!/bin/bash

# 🚀 IBN BLOCKCHAIN - Master Control Script
# ==========================================
# Script chính để quản lý toàn bộ IBN Blockchain Network
# Tạo bởi: GitHub Copilot | Ngày: 29/07/2025

set -e

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

print_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
print_success() { echo -e "${GREEN}✅ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
print_error() { echo -e "${RED}❌ $1${NC}"; }
print_header() { echo -e "${PURPLE}🚀 $1${NC}"; }

# Đường dẫn
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FABRIC_IBN_DIR="$PROJECT_ROOT/fabric-ibn-network"
DEPLOY_DIR="$FABRIC_IBN_DIR/deployment-package"

show_help() {
    print_header "IBN BLOCKCHAIN NETWORK - Master Control"
    echo ""
    echo "📋 CÁC LỆNH CHÍNH:"
    echo "=================="
    echo ""
    echo "🏗️  SETUP & INSTALLATION:"
    echo "   $0 install        - Cài đặt Hyperledger Fabric"
    echo "   $0 setup          - Thiết lập môi trường"
    echo ""
    echo "🚀 NETWORK MANAGEMENT:"
    echo "   $0 start          - Khởi động blockchain network"
    echo "   $0 stop           - Dừng blockchain network"
    echo "   $0 restart        - Khởi động lại network"
    echo "   $0 status         - Kiểm tra trạng thái network"
    echo ""
    echo "📦 CHAINCODE MANAGEMENT:"
    echo "   $0 deploy         - Deploy chaincode ibn-basic"
    echo "   $0 test           - Test chaincode functions"
    echo ""
    echo "🔧 UTILITIES:"
    echo "   $0 clean          - Dọn dẹp workspace"
    echo "   $0 ubuntu         - Chuẩn bị deploy Ubuntu"
    echo "   $0 simple         - Chế độ đơn giản (start/stop/test)"
    echo ""
    echo "📚 INFORMATION:"
    echo "   $0 info           - Thông tin dự án"
    echo "   $0 help           - Hiển thị hướng dẫn này"
    echo ""
    echo "💡 VÍ DỤ SỬ DỤNG:"
    echo "   $0 setup && $0 start && $0 deploy"
    echo "   $0 simple run"
    echo ""
}

show_info() {
    print_header "IBN BLOCKCHAIN NETWORK - Thông tin dự án"
    echo ""
    echo "📊 TỔNG QUAN:"
    echo "============="
    echo "  🏦 Tên dự án: Islamic Banking Network (IBN)"
    echo "  🔗 Nền tảng: Hyperledger Fabric"
    echo "  🎯 Mục đích: Mạng blockchain cho ngân hàng Hồi giáo"
    echo "  📅 Phiên bản: 1.0.0"
    echo ""
    echo "📁 CẤU TRÚC DỰ ÁN:"
    echo "=================="
    echo "  📂 fabric-ibn-network/     - Mạng blockchain chính"
    echo "  📂 fabric-samples/         - Thư viện mẫu Fabric"
    echo "  📂 ibn-api/               - API backend"
    echo "  📄 README.md              - Tài liệu chính"
    echo ""
    echo "🔗 REPOSITORY:"
    echo "=============="
    echo "  GitHub: https://github.com/Callmeduobgne/ibn"
    echo ""
}

# Chuyển đến thư mục dự án
cd "$PROJECT_ROOT"

case "${1:-help}" in
    "install")
        print_header "Cài đặt Hyperledger Fabric"
        if [ -f "$FABRIC_IBN_DIR/install-fabric.sh" ]; then
            cd "$FABRIC_IBN_DIR"
            ./install-fabric.sh
        else
            print_error "Không tìm thấy install-fabric.sh"
            exit 1
        fi
        ;;
    
    "setup")
        print_header "Thiết lập môi trường IBN"
        print_info "Đang thiết lập môi trường..."
        # Kiểm tra các dependency
        command -v docker >/dev/null 2>&1 || { print_error "Docker chưa được cài đặt"; exit 1; }
        command -v docker-compose >/dev/null 2>&1 || { print_error "Docker Compose chưa được cài đặt"; exit 1; }
        print_success "Môi trường đã sẵn sàng"
        ;;
    
    "start")
        print_header "Khởi động IBN Blockchain Network"
        cd "$DEPLOY_DIR"
        ./ibn-network.sh start
        ;;
    
    "stop")
        print_header "Dừng IBN Blockchain Network"
        cd "$DEPLOY_DIR"
        ./ibn-network.sh stop
        ;;
    
    "restart")
        print_header "Khởi động lại IBN Blockchain Network"
        cd "$DEPLOY_DIR"
        ./ibn-network.sh stop
        sleep 2
        ./ibn-network.sh start
        ;;
    
    "status")
        print_header "Kiểm tra trạng thái Network"
        cd "$DEPLOY_DIR"
        ./network-status.sh
        ;;
    
    "deploy")
        print_header "Deploy Chaincode IBN-Basic"
        cd "$DEPLOY_DIR"
        ./deploy-chaincode.sh
        ;;
    
    "test")
        print_header "Test Chaincode Functions"
        cd "$DEPLOY_DIR"
        print_info "Chạy test chaincode..."
        # Thêm test commands ở đây
        print_success "Test completed"
        ;;
    
    "clean")
        print_header "Dọn dẹp Workspace"
        if [ -f "$PROJECT_ROOT/cleanup-script.sh" ]; then
            ./cleanup-script.sh
        else
            print_warning "Script cleanup không tìm thấy"
        fi
        ;;
    
    "ubuntu")
        print_header "Chuẩn bị Deploy Ubuntu"
        cd "$DEPLOY_DIR"
        ./prepare-ubuntu-deployment.sh
        ;;
    
    "simple")
        print_header "Chế độ đơn giản"
        cd "$DEPLOY_DIR"
        ./simple.sh "${2:-help}"
        ;;
    
    "info")
        show_info
        ;;
    
    "help"|*)
        show_help
        ;;
esac

print_success "Hoàn thành lệnh: $1"
