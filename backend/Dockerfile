# ==============================================================================
# Verdant Academy Backend - Production Dockerfile
# Multi-stage, unprivileged user, lean Alpine base
# ==============================================================================

FROM node:20-alpine AS base

WORKDIR /app

# Install curl for healthcheck
RUN apk add --no-cache curl

# Copy dependency manifests
COPY package*.json ./

# Install only production dependencies
RUN npm ci --omit=dev --ignore-scripts

# Copy application source code
COPY . .

# Run as non-privileged node user for security
RUN chown -R node:node /app
USER node

# Expose default backend port
EXPOSE 5000

# Container healthcheck against /api/v1/health
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:5000/api/v1/health || exit 1

# Start the Node.js API server
CMD ["node", "server.js"]

