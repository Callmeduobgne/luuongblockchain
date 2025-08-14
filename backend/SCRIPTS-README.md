# IBN Backend Scripts Documentation

## 🚀 **Server Startup Scripts**

### Development Mode
- **`dev.sh`** - Quick development startup (port 5003)
  - Uses `quick_start.py` for fast boot
  - Skips Fabric initialization
  - Uses local venv
  
- **`wsl-dev.sh`** - WSL development setup (port 5001)  
  - Auto-installs dependencies
  - Starts MongoDB via docker-compose-simple.yml
  - Full environment setup

### Production Mode
- **`prod.sh`** - Production startup (port 5002)
  - Full initialization
  - Uses `app.py` with all features
  - Production environment

## 🐍 **Python Scripts**

### Core Scripts
- **`app.py`** - Main Flask application (production)
- **`quick_start.py`** - Fast development startup
- **`start_server.py`** - Generic server launcher with dependency checks

### Utility Scripts  
- **`create_admin.py`** - Create admin user in MongoDB
- **`simple_dashboard_server.py`** - Standalone testing server (mock APIs)

## 📋 **Usage Examples**

```bash
# Development (fast)
./dev.sh

# Development (WSL with full setup)  
./wsl-dev.sh

# Production
./prod.sh

# Create admin user
python create_admin.py

# Test dashboard APIs only
python simple_dashboard_server.py
```

## 🗂️ **File Organization**
- Keep all startup scripts in backend root
- Python scripts handle environment detection
- Each script serves specific use case
- No duplicate functionality after cleanup
