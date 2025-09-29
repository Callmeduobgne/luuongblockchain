#!/bin/bash

# Start IBN Production Environment
# This script starts the production setup with Redis, optimized backend, and Nginx frontend

echo "🚀 Starting IBN Production Environment..."

# Check if .env file exists
if [ ! -f .env ]; then
    echo "📝 Creating .env from template..."
    cp env.production.example .env
    echo "⚠️ Please edit .env file with your production values before continuing!"
    echo "🔑 Update SECRET_KEY, JWT_SECRET_KEY, REDIS_PASSWORD, and other sensitive values"
    exit 1
fi

# Source environment variables
set -a
source .env
set +a

echo "🔍 Production Configuration:"
echo "   - Flask Environment: ${FLASK_ENV:-development}"
echo "   - Redis URL: ${REDIS_URL:-not configured}"
echo "   - Fabric SDK: ${FABRIC_ENABLE_SDK:-false}"
echo "   - Database: ${USE_REAL_DATABASE:-false}"

# Check if Fabric network is running
echo "🔗 Checking Fabric network..."
FABRIC_CLI_NAME=${FABRIC_CLI_CONTAINER:-cli}
if docker ps --format '{{.Names}}' | grep -q "^${FABRIC_CLI_NAME}$"; then
    echo "✅ Fabric network is running (CLI: ${FABRIC_CLI_NAME})"
else
    echo "❌ Fabric network CLI container '${FABRIC_CLI_NAME}' not found."
    echo "   Please start your Fabric network before running production."
    echo "   Example: cd ibn1/fabric-ibn-network && docker-compose up -d"
    exit 1
fi

# Build and start production services
echo "🔨 Building production images..."
docker-compose -f docker-compose-production.yml build

echo "🌟 Starting production services..."
docker-compose -f docker-compose-production.yml up -d

# Wait for services to start
echo "⏳ Waiting for services to start..."
sleep 10

# Check service health
echo "🏥 Checking service health..."

# Check Redis
if docker-compose -f docker-compose-production.yml exec -T redis redis-cli ping | grep -q PONG; then
    echo "✅ Redis: Healthy"
else
    echo "❌ Redis: Not responding"
fi

# Check Backend
if curl -f http://localhost:5001/api/v1/health >/dev/null 2>&1; then
    echo "✅ Backend: Healthy"
else
    echo "❌ Backend: Not responding"
fi

# Check Frontend
if curl -f http://localhost:3001/health >/dev/null 2>&1; then
    echo "✅ Frontend: Healthy"
else
    echo "❌ Frontend: Not responding"
fi

echo ""
echo "🎉 Production environment is ready!"
echo ""
echo "📊 Service URLs:"
echo "   🌐 Frontend:    http://localhost:3001"
echo "   🔧 Backend API: http://localhost:5001/api/v1"
echo "   📈 Monitoring:  http://localhost:9090 (if enabled)"
echo ""
echo "🔧 Management Commands:"
echo "   📊 View logs:     docker-compose -f docker-compose-production.yml logs -f [service]"
echo "   🛑 Stop:          docker-compose -f docker-compose-production.yml down"
echo "   🔄 Restart:       docker-compose -f docker-compose-production.yml restart [service]"
echo "   🏥 Health check:  docker-compose -f docker-compose-production.yml ps"
echo ""
echo "🎯 Default Login (if admin user exists):"
echo "   📧 Email: test1@example.com (or admin@ibn.com)"
echo "   🔑 Password: (check database or create new admin)"
echo ""

# Optional: Create admin user if needed
read -p "🤔 Would you like to create a new admin user? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    docker-compose -f docker-compose-production.yml exec backend python create_admin.py
fi

echo "✨ Production setup complete!"
