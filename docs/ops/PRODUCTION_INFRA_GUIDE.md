# Outline Production Infrastructure & Operations Guide

This guide documents the complete production infrastructure architecture, deployment options, automated database backups, disaster recovery, and operational procedures for Outline.

---

## Architecture Overview

```
                          Internet / Clients
                                 │
                   ┌─────────────┴─────────────┐
                   │    Port 80 / 443 / UDP    │
                   │ Caddy Edge Proxy (HTTP/3) │
                   │  (Auto-HTTPS & Hardening) │
                   └─────────────┬─────────────┘
                                 │ HTTP / reverse_proxy
                   ┌─────────────┴─────────────┐
                   │   outline-app Container   │
                   │   Node 22 (Alpine Linux)  │
                   │  dumb-init / Unpriv. User │
                   └──────┬─────────────┬──────┘
                          │             │
        ┌─────────────────┴────┐   ┌────┴─────────────────┐
        │  SQLite Database     │   │ outline-backup       │
        │  WAL mode, Pragmas   │   │ Periodic online VAC  │
        │  /app/data Volume    │   │ /app/backups Volume  │
        └──────────────────────┘   └──────────────────────┘
```

---

## 1. Quick Start: Single-Command Production Deployment

### Prerequisites
- Docker Engine 24+ & Docker Compose v2+
- A registered domain (e.g., `outline.example.com`) pointing to your server's public IP
- Ports 80 and 443 open in your firewall

### Step 1: Clone & Configure Environment
```bash
git clone https://github.com/your-org/outline.git /opt/outline
cd /opt/outline

# Copy and populate production secrets
cp .env.production.example .env.production
nano .env.production
```

Ensure you configure:
- `SESSION_SECRET`: Generate with `openssl rand -base64 48`
- `APP_DOMAIN`: Your public domain (e.g., `outline.example.com`)
- `APP_BASE_URL`: `https://outline.example.com`
- `ACME_EMAIL`: Your admin email for Let's Encrypt TLS notices
- External API keys (YouTube, Nvidia, Resend, OAuth)

### Step 2: Start the Production Stack
```bash
docker compose -f docker-compose.prod.yml up -d --build
```

### Step 3: Verify Running Services
```bash
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f app
```

Verify the deep health check:
```bash
curl -I https://outline.example.com/api/health
```

---

## 2. Infrastructure Components

### Containerization (`Dockerfile`)
- **Base**: `node:22-alpine` (hardened, minimal image footprint)
- **Init System**: `dumb-init` as PID 1 to ensure POSIX signal propagation (`SIGTERM`/`SIGINT`) and zombie process reaping
- **Least Privilege**: Runs as unprivileged `node` user (`UID 1000`)
- **Healthcheck**: In-container node fetch polling `/api/health` with SQLite ping
- **Filesystem Permissions**: Code files are read-only; only `/app/data` and `/app/backups` are writable

### Reverse Proxy (`deploy/caddy/Caddyfile`)
- **Automated TLS**: Auto-provisioned and auto-renewed certificates via Let's Encrypt or ZeroSSL
- **Protocols**: HTTP/2, HTTP/3 (QUIC over UDP 443), and WebSocket proxying
- **Compression**: Dynamic gzip and zstandard compression
- **Security Headers**: HSTS (`max-age=31536000`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, and strict referrer policy

*(An alternative enterprise Nginx configuration is also available at `deploy/nginx/nginx.conf`)*

---

## 3. Automated Online Database Backups

Because Outline uses SQLite in WAL mode, backups must be taken using SQLite's online non-blocking `VACUUM INTO` API to guarantee ACID consistency without locking live readers or writers.

### Automated Sidecar Daemon
The `backup` service in `docker-compose.prod.yml` runs continuously:
- Takes a point-in-time snapshot every 24 hours (configurable via `BACKUP_INTERVAL_HOURS`)
- Gzip-compresses the archive (`outline-backup-<timestamp>.sqlite.gz`)
- Automatically prunes backups older than 14 days (configurable via `BACKUP_RETENTION_DAYS`)
- Stored safely in the persistent `outline-backups` volume

### Manual On-Demand Backup
Run a manual backup at any time:
```bash
# Inside container or on host:
npm run backup
```

---

## 4. Disaster Recovery & Database Restoration

To restore from a backup archive:

```bash
# 1. Stop the application container to avoid concurrent writes
docker compose -f docker-compose.prod.yml stop app

# 2. Run the restoration tool
node scripts/restore_db.mjs /path/to/outline-backup-2026-11-26T16-00-00Z.sqlite.gz

# 3. Restart the application
docker compose -f docker-compose.prod.yml start app
```

The restoration script automatically:
1. Decompresses the backup to a temporary file
2. Executes `PRAGMA integrity_check` to verify zero corruption
3. Preserves an emergency backup of the existing database
4. Performs an atomic file rename to replace the database
5. Purges stale `-wal` and `-shm` index files

---

## 5. VM / Bare-Metal Deployment (Systemd & PM2)

If deploying directly on a Linux virtual machine without Docker:

### Option A: Systemd Service
```bash
# Copy systemd unit file
sudo cp deploy/systemd/outline.service /etc/systemd/system/

# Reload systemd daemon and enable service
sudo systemctl daemon-reload
sudo systemctl enable --now outline

# Inspect service logs
journalctl -u outline -f
```

### Option B: PM2 Process Manager
```bash
npm install -g pm2
pm2 start ecosystem.config.cjs --env production
pm2 save
pm2 startup
```

---

## 6. Continuous Integration (GitHub Actions)

The workflow `.github/workflows/ci.yml` runs on all pushes and pull requests to `master`/`main`:
1. **Syntax Integrity**: AST parse check across all `.mjs` server files
2. **Regression Testing**: Runs `scripts/test_runner.mjs` (36 tests)
3. **Security Testing**: Runs `scratch/test_security_fixes.mjs`
4. **Container Build Verification**: Builds the production Docker image and runs a live healthcheck smoke test in CI
