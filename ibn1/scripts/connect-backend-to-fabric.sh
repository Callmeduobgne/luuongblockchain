#!/bin/bash
# Script to connect backend to Fabric network

echo "🔗 Connecting backend to Fabric network..."

# Wait for backend to be ready
echo "⏳ Waiting for backend container to be ready..."
sleep 10

# Connect backend to Fabric network
echo "🔌 Connecting ibn-backend to fabric-ibn-network_fabric-network..."
docker network connect fabric-ibn-network_fabric-network ibn-backend

# Verify connection
echo "✅ Verifying connection..."
if docker network inspect fabric-ibn-network_fabric-network | grep -q ibn-backend; then
    echo "✅ Backend successfully connected to Fabric network!"
else
    echo "❌ Failed to connect backend to Fabric network"
    exit 1
fi

# Test API
echo "🧪 Testing API..."
sleep 5
curl -s http://localhost:5001/api/v1/fabric/health | grep -q "healthy" && echo "✅ API is healthy!" || echo "❌ API is not healthy"
