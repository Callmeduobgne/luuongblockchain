# Backend Dockerfile - Đơn giản nhất
FROM python:3.9-slim

WORKDIR /app

# Install Docker CLI for Fabric integration via docker exec
RUN apt-get update \
    && apt-get install -y --no-install-recommends docker-cli ca-certificates curl \
    && rm -rf /var/lib/apt/lists/*

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements và install
COPY requirements.txt .
RUN pip install -r requirements.txt

# Copy source code
COPY . .

# Expose port
EXPOSE 5001

# Start command
CMD ["python", "app.py"]