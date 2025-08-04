#!/bin/bash

# Generate Secure Secrets for IBN Blockchain Network
# Tạo các secret keys mạnh để thay thế hardcoded values

echo "🔐 Generating secure secrets for IBN Blockchain Network..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() { echo -e "${BLUE}[SECRETS]${NC} $1"; }
print_success() { echo -e "${GREEN}[SUCCESS]${NC} $1"; }
print_warning() { echo -e "${YELLOW}[WARNING]${NC} $1"; }
print_error() { echo -e "${RED}[ERROR]${NC} $1"; }

# Check if openssl is available
if ! command -v openssl &> /dev/null; then
    print_error "OpenSSL is required but not installed"
    exit 1
fi

print_status "Generating cryptographically secure secrets..."

# Generate strong random secrets (64 characters each)
SECRET_KEY=$(openssl rand -hex 32)
JWT_SECRET_KEY=$(openssl rand -hex 32)
MONGO_ROOT_PASSWORD=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)
MONGO_EXPRESS_PASSWORD=$(openssl rand -base64 16 | tr -d "=+/" | cut -c1-12)

# Generate admin password (will be changed on first login)
ADMIN_TEMP_PASSWORD=$(openssl rand -base64 16 | tr -d "=+/" | cut -c1-16)

print_status "Creating secure environment configuration..."

# Create backend/.env file
cat > backend/.env << EOF
# IBN Blockchain Network - Secure Configuration
# Generated on $(date)
# WARNING: Keep this file secure and never commit to version control!

# Flask Application Security
SECRET_KEY=${SECRET_KEY}
JWT_SECRET_KEY=${JWT_SECRET_KEY}
FLASK_ENV=production

# Database Configuration with Authentication
MONGODB_URI=mongodb://ibn_admin:${MONGO_ROOT_PASSWORD}@mongodb:27017/ibn?authSource=admin
MONGO_ROOT_USERNAME=ibn_admin
MONGO_ROOT_PASSWORD=${MONGO_ROOT_PASSWORD}

# MongoDB Express Authentication
MONGO_EXPRESS_USERNAME=admin
MONGO_EXPRESS_PASSWORD=${MONGO_EXPRESS_PASSWORD}

# Fabric Network
FABRIC_NETWORK_PATH=/fabric-network

# Security Settings
JWT_ACCESS_TOKEN_EXPIRES=3600
PASSWORD_MIN_LENGTH=12
REQUIRE_STRONG_PASSWORDS=true

# Admin Temporary Password (CHANGE ON FIRST LOGIN)
ADMIN_TEMP_PASSWORD=${ADMIN_TEMP_PASSWORD}
EOF

# Set secure file permissions
chmod 600 backend/.env

print_success "Environment file created: backend/.env"

# Create frontend environment file
cat > frontend/.env.local << EOF
# IBN Blockchain Network Frontend Configuration
# Generated on $(date)

# Backend API Configuration
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXT_PUBLIC_APP_NAME=IBN Blockchain Network
NEXT_PUBLIC_APP_VERSION=1.0.0

# Development Settings
NEXT_PUBLIC_DEBUG=false
NEXT_PUBLIC_LOG_LEVEL=info
EOF

chmod 600 frontend/.env.local

print_success "Frontend environment file created: frontend/.env.local"

# Display generated credentials
echo ""
echo "🔑 GENERATED CREDENTIALS:"
echo "=========================="
echo "MongoDB Admin Username: ibn_admin"
echo "MongoDB Admin Password: ${MONGO_ROOT_PASSWORD}"
echo ""
echo "MongoDB Express Username: admin"
echo "MongoDB Express Password: ${MONGO_EXPRESS_PASSWORD}"
echo ""
echo "Admin Temporary Password: ${ADMIN_TEMP_PASSWORD}"
echo "=========================="
echo ""
print_warning "IMPORTANT SECURITY NOTES:"
echo "  1. Save these passwords in a secure password manager"
echo "  2. Change admin password immediately after first login"
echo "  3. Never commit .env files to version control"
echo "  4. Rotate secrets regularly in production"
echo "  5. Use HTTPS in production environments"
echo ""

# Update .gitignore to ensure .env files are ignored
print_status "Updating .gitignore to protect environment files..."

# Add to main .gitignore
if ! grep -q "backend/.env" .gitignore 2>/dev/null; then
    echo "" >> .gitignore
    echo "# Environment Files (Security)" >> .gitignore
    echo "backend/.env" >> .gitignore
    echo "backend/.env.*" >> .gitignore
    echo "frontend/.env.local" >> .gitignore
    echo "frontend/.env.*" >> .gitignore
fi

# Add to backend .gitignore if it exists
if [ -f "backend/.gitignore" ]; then
    if ! grep -q ".env" backend/.gitignore; then
        echo ".env" >> backend/.gitignore
        echo ".env.*" >> backend/.gitignore
    fi
fi

print_success "GitIgnore updated to protect environment files"

# Create backup of old configuration if it exists
if [ -f "backend/config/__init__.py" ]; then
    print_status "Creating backup of old configuration..."
    cp backend/config/__init__.py backend/config/__init__.py.backup.$(date +%Y%m%d_%H%M%S)
    print_success "Backup created"
fi

echo ""
print_success "🎉 Secure secrets generation completed!"
echo ""
echo "📋 Next Steps:"
echo "  1. Run: ./setup-security.sh (to apply all security changes)"
echo "  2. Restart services: ./stop-ibn.sh && ./start-ibn.sh"
echo "  3. Login with admin@ibn.com and temporary password"
echo "  4. Change admin password immediately"
echo ""
echo "🔒 Security Status: IMPROVED"
echo "   - Strong cryptographic secrets generated"
echo "   - Environment files secured"
echo "   - GitIgnore updated"
echo "   - File permissions set"
