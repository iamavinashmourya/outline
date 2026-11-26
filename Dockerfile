# syntax=docker/dockerfile:1
FROM node:22-alpine

# Set production environment flags
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4174 \
    DATABASE_PATH=/app/data/outline.sqlite \
    TRUST_PROXY=true

# Set working directory
WORKDIR /app

# Install dumb-init for proper signal handling and PID 1 zombie reaping
RUN apk add --no-cache dumb-init

# Copy package manifests
COPY package.json ./

# Copy application source code
COPY bootstrap.mjs server.mjs ./
COPY src/ ./src/
COPY public/ ./public/
COPY scripts/ ./scripts/

# Create data and backup directories with proper unprivileged ownership
RUN mkdir -p /app/data /app/backups && \
    chown -R node:node /app

# Switch to unprivileged node user
USER node

# Expose internal HTTP port
EXPOSE 4174

# Production health check against live SQLite-backed endpoint
HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:4174/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# Use dumb-init to guarantee clean SIGTERM/SIGINT propagation
ENTRYPOINT ["/usr/bin/dumb-init", "--"]

CMD ["node", "bootstrap.mjs"]
