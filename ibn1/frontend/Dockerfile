# Frontend Dockerfile - Fixed version
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Ensure config/api.js exists with proper content (no /api/v1 suffix)
RUN mkdir -p config
RUN cat > config/api.js << 'EOF'
export const API_BASE_URL = (typeof process !== 'undefined' && process.env && process.env.NEXT_PUBLIC_API_URL)
  ? process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, '').replace(/\/api\/v1$/i, '')
  : 'http://localhost:5001';
EOF

# Debug: Check file structure
RUN echo "=== File structure ==="
RUN ls -la
RUN echo "=== Config directory ==="
RUN ls -la config/
RUN echo "=== API config file ==="
RUN cat config/api.js

# Build app
RUN npm run build

# Expose port
EXPOSE 3001

# Start command
CMD ["npm", "start"]
