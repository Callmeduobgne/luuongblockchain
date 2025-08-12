# IBN Blockchain Network Backend

Flask-based backend API for IBN Blockchain Network management system.

## Features

- **Authentication & Authorization**: JWT-based auth with role-based permissions
- **User Management**: CRUD operations for users with different roles (admin, leader, developer)
- **Project Management**: Project creation and member management
- **Channel Management**: Blockchain channel lifecycle management
- **Chaincode Management**: Chaincode deployment and invocation
- **Fabric Integration**: Hyperledger Fabric SDK integration
- **Analytics**: Dashboard statistics and performance metrics
- **MongoDB Integration**: Document-based data storage
- **Docker Support**: Containerized deployment

## Quick Start

### Prerequisites

- Python 3.9+
- MongoDB
- Docker (optional)

### Local Development

1. **Clone and setup**:

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

2. **Start MongoDB**:

```bash
docker run -d --name mongodb -p 27017:27017 mongo:6.0
```

3. **Configure environment**:

```bash
cp .env.example .env
# Edit .env with your settings
```

4. **Run the application**:

```bash
python app.py
```

The API will be available at `http://localhost:5001`

### Docker Deployment

1. **Start all services**:

```bash
docker compose up -d
```

2. **Check status**:

```bash
docker-compose ps
```

3. **View logs**:

```bash
docker-compose logs -f backend
```

## API Endpoints

### Authentication

- `POST /api/v1/auth/login` - User login
- `GET /api/v1/auth/me` - Get current user
- `POST /api/v1/auth/logout` - User logout
- `POST /api/v1/auth/refresh` - Refresh token
- `POST /api/v1/auth/change-password` - Change password

### User Management

- `GET /api/v1/users` - List users
- `POST /api/v1/users` - Create user
- `GET /api/v1/users/:id` - Get user details
- `PUT /api/v1/users/:id` - Update user
- `DELETE /api/v1/users/:id` - Delete user

### Project Management

- `GET /api/v1/projects` - List projects
- `POST /api/v1/projects` - Create project
- `GET /api/v1/projects/:id` - Get project details
- `PUT /api/v1/projects/:id` - Update project
- `DELETE /api/v1/projects/:id` - Delete project
- `POST /api/v1/projects/:id/members` - Add member
- `DELETE /api/v1/projects/:id/members/:userId` - Remove member

### Channel Management

- `GET /api/v1/channels` - List channels
- `POST /api/v1/channels` - Create channel
- `GET /api/v1/channels/:id` - Get channel details
- `PUT /api/v1/channels/:id` - Update channel
- `DELETE /api/v1/channels/:id` - Delete channel
- `GET /api/v1/channels/:id/blocks` - Get channel blocks
- `GET /api/v1/channels/:id/transactions` - Get transactions
- `POST /api/v1/channels/:id/sync` - Sync with blockchain

### Chaincode Management

- `GET /api/v1/chaincodes` - List chaincodes
- `POST /api/v1/chaincodes` - Deploy chaincode
- `GET /api/v1/chaincodes/:id` - Get chaincode details
- `PUT /api/v1/chaincodes/:id` - Update chaincode
- `DELETE /api/v1/chaincodes/:id` - Delete chaincode
- `POST /api/v1/chaincodes/:id/invoke` - Invoke function
- `POST /api/v1/chaincodes/:id/query` - Query function
- `GET /api/v1/chaincodes/:id/history` - Invocation history

### Fabric Network

- `GET /api/v1/fabric/status` - Network status
- `GET /api/v1/fabric/peers` - Peer status
- `GET /api/v1/fabric/orderers` - Orderer status
- `POST /api/v1/fabric/test` - Test connection
- `GET /api/v1/fabric/profile` - Network profile

### Analytics

- `GET /api/v1/analytics/dashboard` - Dashboard statistics
- `GET /api/v1/analytics/metrics` - Network metrics
- `GET /api/v1/analytics/activities` - Recent activities
- `GET /api/v1/analytics/performance` - Performance metrics
- `GET /api/v1/analytics/reports` - Custom reports

## Default Credentials

- **Email**: <admin@ibn.com>
- **Password**: admin123

## Environment Variables

See `.env.example` for all variables. Minimal dev:

```env
SECRET_KEY=change-me
JWT_SECRET_KEY=change-me
MONGODB_URI=mongodb://localhost:27017/ibn
FLASK_ENV=development
PORT=5001
FABRIC_NETWORK_PATH=../fabric-ibn-network
```

## Architecture

```
backend/
├── app.py                    # Main Flask application
├── config/                   # Configuration files
├── models/                   # Database models
├── routes/                   # API routes
├── services/                 # Business logic services
├── requirements.txt          # Python dependencies
├── Dockerfile               # Docker configuration
└── docker-compose.yml       # Multi-container setup
```

## Testing

```bash
# Health check
curl http://localhost:5001/health

# Login
curl -X POST http://localhost:5001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "admin@ibn.com", "password": "admin123"}'

# Get users (with token)
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:5001/api/v1/users
```

## Development

1. **Add new routes**: Create new blueprint in `routes/`
2. **Add new models**: Create new model in `models/`
3. **Add new services**: Create new service in `services/`
4. **Register blueprints**: Add to `app.py`

## Production Deployment

1. **Set environment variables**
2. **Use production database**
3. **Enable HTTPS**
4. **Configure reverse proxy**
5. **Set up monitoring**

## Support

For issues and questions, please check the project documentation or create an issue in the repository.
