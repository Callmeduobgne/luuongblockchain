# IBN Backend Dependencies Setup Script (PowerShell)

Write-Host "🔧 Setting up IBN Backend Dependencies..." -ForegroundColor Blue

# Check if we're in the right directory
if (-not (Test-Path "requirements.txt")) {
    Write-Host "❌ Please run this script from the backend directory" -ForegroundColor Red
    exit 1
}

# Check Python version
Write-Host "🐍 Checking Python version..." -ForegroundColor Blue
$pythonVersion = python --version 2>&1
Write-Host "Python version: $pythonVersion" -ForegroundColor Green

# Check if virtual environment exists
if (Test-Path "venv") {
    Write-Host "📦 Virtual environment already exists" -ForegroundColor Yellow
} else {
    Write-Host "📦 Creating virtual environment..." -ForegroundColor Yellow
    python -m venv venv
}

# Activate virtual environment
Write-Host "🔌 Activating virtual environment..." -ForegroundColor Yellow
& "venv/Scripts/Activate.ps1"

# Upgrade pip
Write-Host "⬆️ Upgrading pip..." -ForegroundColor Yellow
python -m pip install --upgrade pip

# Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
pip install -r requirements.txt

# Verify installation
Write-Host "✅ Verifying installation..." -ForegroundColor Blue
try {
    python -c "
import flask
import flask_cors
import flask_jwt_extended
import flask_limiter
import pymongo
print('✅ All dependencies installed successfully!')
"
    Write-Host "✅ All dependencies verified!" -ForegroundColor Green
} catch {
    Write-Host "❌ Dependency verification failed" -ForegroundColor Red
    exit 1
}

# Test app.py syntax
Write-Host "🔍 Testing app.py syntax..." -ForegroundColor Blue
try {
    python -m py_compile app.py
    Write-Host "✅ app.py syntax is correct" -ForegroundColor Green
} catch {
    Write-Host "❌ app.py has syntax errors" -ForegroundColor Red
    exit 1
}

Write-Host "🎉 Backend setup complete!" -ForegroundColor Green
Write-Host "💡 To start the backend:" -ForegroundColor Blue
Write-Host "   .\venv\Scripts\Activate.ps1" -ForegroundColor Cyan
Write-Host "   python app.py" -ForegroundColor Cyan

