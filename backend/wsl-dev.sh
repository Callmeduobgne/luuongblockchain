#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

# Ensure venv exists
if [[ ! -d venv ]]; then
  echo "[wsl-dev] Creating Python venv..."
  python3 -m venv venv
fi

# Activate venv
source venv/bin/activate

# Install deps
python3 -m pip install -U pip
python3 -m pip install -r requirements.txt

# Ensure Mongo is up (Docker in WSL)
if command -v docker &>/dev/null; then
  echo "[wsl-dev] Starting Mongo (docker compose)..."
  docker compose -f docker-compose-simple.yml up -d
else
  echo "[wsl-dev] Docker not found in WSL. Make sure Mongo is running at localhost:27017"
fi

# Free port 5001
( fuser -k 5001/tcp 2>/dev/null || true )

# Env
export FLASK_ENV=development
export FLASK_DEBUG=1
export PORT=5001
export MONGODB_URI="mongodb://localhost:27017/ibn"
export JWT_SECRET_KEY="localdevjwtsecretkeylocaldevjwtsecretkey"
export SECRET_KEY="localdevflasksecretkeylocaldevflasksecretkey"
export QUICK_START=0

# Run
python3 start_server.py
