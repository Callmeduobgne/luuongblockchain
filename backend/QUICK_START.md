# IBN Backend Quick Start Guide

## 🚀 Fast Development Startup

### Quick Start (Recommended for Development)
```bash
# Navigate to backend directory
cd backend

# Quick start (0.6s startup time)
./dev.sh
```

### Production Start (Full Initialization)
```bash
# Navigate to backend directory
cd backend

# Production start (full features)
./prod.sh
```

### Manual Start Options

#### Development Mode (Fast)
```bash
source venv/bin/activate
export SKIP_FABRIC_INIT=1
export SKIP_DB_INDEXES=1
export QUICK_START=1
python quick_start.py
```

#### Production Mode (Full)
```bash
source venv/bin/activate
python app.py
```

## ⚡ Performance Comparison

| Mode | Startup Time | Features |
|------|-------------|----------|
| Quick Start | ~0.6s | Core APIs, Skip heavy init |
| Production | ~3-5s | Full features, All services |

## 🎯 Quick Start Optimizations

### What's Skipped in Quick Start:
- ✅ Database index creation
- ✅ Fabric network initialization  
- ✅ Heavy service connections
- ✅ Production validations

### What's Included:
- ✅ Core API endpoints
- ✅ Database connections
- ✅ Authentication
- ✅ Analytics endpoints
- ✅ Hot reload for development

## 🔧 Environment Variables

| Variable | Quick Start | Production |
|----------|------------|------------|
| `SKIP_FABRIC_INIT` | 1 | 0 |
| `SKIP_DB_INDEXES` | 1 | 0 |
| `QUICK_START` | 1 | 0 |
| `FLASK_DEBUG` | 1 | 0 |

## 📊 Usage Examples

### Start for Frontend Development
```bash
./dev.sh  # Fast startup for API testing
```

### Start for Full Testing
```bash
./prod.sh  # Full features for integration testing
```

### Kill Running Backend
```bash
lsof -ti:5002 | xargs kill -9
```

## 🎉 Benefits

- **10x faster startup** for development
- **Hot reload** enabled
- **All core APIs** available
- **Database connections** working
- **Analytics endpoints** functional
