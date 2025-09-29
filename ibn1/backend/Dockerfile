# Backend Dockerfile - Production ready
FROM python:3.9-slim

WORKDIR /app

# Install system dependencies
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        docker-cli \
        ca-certificates \
        curl \
        gcc \
        libc6-dev \
        && rm -rf /var/lib/apt/lists/*

# Create non-root user and add to docker group
RUN groupadd -r appuser && useradd -r -g appuser appuser \
    && groupadd docker || true \
    && usermod -aG docker appuser

# Create directories
RUN mkdir -p /app/logs && chown -R appuser:appuser /app

# Copy requirements and install Python dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source code
COPY . .

# Set permissions
RUN chown -R appuser:appuser /app

# Switch to non-root user
USER appuser

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:5001/api/v1/health || exit 1

# Expose port
EXPOSE 5001

# Start command - use Gunicorn in production, Flask dev server otherwise
CMD if [ "$FLASK_ENV" = "production" ]; then \
        gunicorn -c gunicorn.conf.py app:app; \
    else \
        python app.py; \
    fi