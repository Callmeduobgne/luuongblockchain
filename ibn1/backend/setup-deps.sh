#!/bin/bash

# IBN Backend Dependencies Setup Script

echo "🔧 Setting up IBN Backend Dependencies..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -f "requirements.txt" ]; then
    echo -e "${RED}❌ Please run this script from the backend directory${NC}"
    exit 1
fi

# Check Python version
echo -e "${BLUE}🐍 Checking Python version...${NC}"
python_version=$(python3 --version 2>&1 | cut -d' ' -f2 | cut -d'.' -f1,2)
echo "Python version: $python_version"

if [ -d "venv" ]; then
    echo -e "${YELLOW}📦 Virtual environment already exists${NC}"
else
    echo -e "${YELLOW}📦 Creating virtual environment...${NC}"
    python3 -m venv venv
fi

# Activate virtual environment
echo -e "${YELLOW}🔌 Activating virtual environment...${NC}"
source venv/bin/activate

# Upgrade pip
echo -e "${YELLOW}⬆️ Upgrading pip...${NC}"
pip install --upgrade pip

# Install dependencies
echo -e "${YELLOW}📦 Installing dependencies...${NC}"
pip install -r requirements.txt

# Verify installation
echo -e "${BLUE}✅ Verifying installation...${NC}"
python -c "
import flask
import flask_cors
import flask_jwt_extended
import flask_limiter
import pymongo
print('✅ All dependencies installed successfully!')
"

# Test app.py syntax
echo -e "${BLUE}🔍 Testing app.py syntax...${NC}"
python -m py_compile app.py
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ app.py syntax is correct${NC}"
else
    echo -e "${RED}❌ app.py has syntax errors${NC}"
    exit 1
fi

echo -e "${GREEN}🎉 Backend setup complete!${NC}"
echo -e "${BLUE}💡 To start the backend:${NC}"
echo -e "   source venv/bin/activate"
echo -e "   python app.py"

