#!/bin/bash

# IBN Docker Management Script
# Quản lý Docker containers cho Frontend, Backend và Database

echo "🐳 IBN Docker Management"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Functions
build_all() {
    echo -e "${BLUE}🔨 Building all services...${NC}"
    docker-compose build --no-cache
}

start_all() {
    echo -e "${BLUE}🚀 Starting all services...${NC}"
    docker-compose up -d
}

stop_all() {
    echo -e "${YELLOW}🛑 Stopping all services...${NC}"
    docker-compose down
}

restart_all() {
    echo -e "${YELLOW}🔄 Restarting all services...${NC}"
    docker-compose restart
}

logs() {
    echo -e "${BLUE}📋 Showing logs...${NC}"
    docker-compose logs -f
}

status() {
    echo -e "${BLUE}📊 Service Status:${NC}"
    docker-compose ps
}

cleanup() {
    echo -e "${RED}🧹 Cleaning up...${NC}"
    docker-compose down -v
    docker system prune -f
}

# Main menu
case "$1" in
    "build")
        build_all
        ;;
    "start")
        start_all
        ;;
    "stop")
        stop_all
        ;;
    "restart")
        restart_all
        ;;
    "logs")
        logs
        ;;
    "status")
        status
        ;;
    "cleanup")
        cleanup
        ;;
    *)
        echo -e "${GREEN}Usage: $0 {build|start|stop|restart|logs|status|cleanup}${NC}"
        echo ""
        echo -e "${BLUE}Commands:${NC}"
        echo -e "  ${GREEN}build${NC}    - Build all Docker images"
        echo -e "  ${GREEN}start${NC}    - Start all services"
        echo -e "  ${GREEN}stop${NC}     - Stop all services"
        echo -e "  ${GREEN}restart${NC}  - Restart all services"
        echo -e "  ${GREEN}logs${NC}     - Show logs"
        echo -e "  ${GREEN}status${NC}   - Show service status"
        echo -e "  ${GREEN}cleanup${NC}  - Clean up everything"
        ;;
esac
