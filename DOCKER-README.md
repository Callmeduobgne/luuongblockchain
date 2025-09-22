# 🐳 IBN Docker Setup

## 📋 Overview
Docker containerization cho IBN Blockchain Network với Frontend, Backend và MongoDB.

## 🚀 Quick Start

### 1. Build và Start tất cả services
```bash
# Build images
./docker-manage.sh build

# Start services
./docker-manage.sh start
```

### 2. Hoặc dùng docker-compose trực tiếp
```bash
# Build và start
docker-compose up --build -d

# Xem logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 📊 Services

| Service | Port | Description |
|---------|------|-------------|
| **Frontend** | 3001 | Next.js React app |
| **Backend** | 5001 | Flask API server |
| **MongoDB** | 27017 | Database |

## 🔧 Management Commands

```bash
# Build all images
./docker-manage.sh build

# Start all services
./docker-manage.sh start

# Stop all services
./docker-manage.sh stop

# Restart all services
./docker-manage.sh restart

# View logs
./docker-manage.sh logs

# Check status
./docker-manage.sh status

# Clean up everything
./docker-manage.sh cleanup
```

## 🌐 Access URLs

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:5001/api/v1
- **Health Check**: http://localhost:5001/api/v1/health
- **MongoDB**: mongodb://localhost:27017

## 🔐 Default Credentials

- **MongoDB Admin**: admin / password123
- **Database**: ibn

## 📁 Project Structure

```
├── docker-compose.yml          # Main compose file
├── docker-manage.sh           # Management script
├── mongodb-init/              # MongoDB initialization
│   └── 01-init-db.js
├── ibn1/
│   ├── backend/
│   │   ├── Dockerfile
│   │   ├── .dockerignore
│   │   └── requirements.txt
│   └── frontend/
│       ├── Dockerfile
│       ├── .dockerignore
│       └── package.json
```

## 🛠️ Development

### Rebuild after code changes
```bash
# Rebuild specific service
docker-compose build backend
docker-compose build frontend

# Restart service
docker-compose restart backend
```

### Debug containers
```bash
# Access backend container
docker exec -it ibn-backend bash

# Access frontend container
docker exec -it ibn-frontend sh

# Access MongoDB
docker exec -it ibn-mongodb mongosh
```

## 🐛 Troubleshooting

### Port conflicts
```bash
# Check what's using ports
netstat -tlnp | grep :3001
netstat -tlnp | grep :5001
netstat -tlnp | grep :27017
```

### Clean restart
```bash
# Stop and remove everything
docker-compose down -v
docker system prune -f

# Rebuild and start
docker-compose up --build -d
```

### View logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mongodb
```

## 🔄 Environment Variables

### Backend (.env)
```env
FLASK_ENV=production
MONGODB_URI=mongodb://admin:password123@mongodb:27017/ibn?authSource=admin
CORS_ORIGINS=http://localhost:3001,http://frontend:3001
JWT_SECRET_KEY=your-super-secret-jwt-key-change-in-production
PORT=5001
```

### Frontend (.env.local)
```env
NODE_ENV=production
NEXT_PUBLIC_API_URL=http://localhost:5001/api/v1
NEXT_PUBLIC_WS_URL=ws://localhost:5001
```

## 📈 Production Deployment

1. **Change default passwords**
2. **Use proper JWT secret**
3. **Configure proper CORS origins**
4. **Use external MongoDB for production**
5. **Enable SSL/TLS**
6. **Set up monitoring**

## 🎯 Benefits

✅ **No dependency conflicts**
✅ **Consistent environment**
✅ **Easy deployment**
✅ **Scalable architecture**
✅ **Isolated services**
✅ **Easy cleanup**
