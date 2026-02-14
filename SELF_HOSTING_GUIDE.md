# Self-Hosting Deployment Guide

## Overview

Your ShiftPro application is now fully configured for self-hosting. This guide covers deploying to your own server with complete independence from Replit or any other platform dependency.

## Architecture

```
┌─────────────────────────────────────────────────┐
│         Your Domain (HTTPS)                     │
│     yourdomain.com / www.yourdomain.com         │
└──────────────────┬──────────────────────────────┘
                   │
                   ↓
         ┌─────────────────────┐
         │  Nginx Reverse      │
         │  Proxy (Port 80/443)│
         └──────────┬──────────┘
                    │
                    ↓
         ┌─────────────────────┐
         │  Node.js Express    │
         │  Server (Port 3000) │
         └──────────┬──────────┘
                    │
        ┌───────────┴──────────────┐
        ↓                          ↓
   ┌─────────────┐        ┌──────────────────┐
   │  React App  │        │   PostgreSQL     │
   │ (Static)    │        │   Database       │
   └─────────────┘        └──────────────────┘
```

## Server Requirements

### Minimum Hardware
- **CPU:** 1-2 cores
- **RAM:** 1-2 GB
- **Storage:** 20 GB SSD
- **Network:** 5 Mbps minimum

### Operating System
- Ubuntu 20.04 LTS or newer (recommended)
- Any Linux with Docker support
- Windows Server (with Docker Desktop)
- macOS (for development/small scale)

### Software
- Docker & Docker Compose (easiest)
- OR Node.js 18+, PostgreSQL 13+, Nginx (manual setup)

## Option 1: Docker Deployment (Recommended)

### Step 1: Prepare Server

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Verify installation
docker --version
docker-compose --version
```

### Step 2: Clone Repository

```bash
# Create app directory
sudo mkdir -p /opt/shiftpro
cd /opt/shiftpro

# Clone your repo
sudo git clone <your-repo-url> .

# Set permissions
sudo chown -R $USER:$USER /opt/shiftpro
```

### Step 3: Configure Environment

```bash
# Create production .env file
nano .env.production

# Paste and configure:
NODE_ENV=production
PORT=3000
APP_URL=https://yourdomain.com
VITE_API_URL=https://yourdomain.com
DATABASE_URL=postgresql://shiftpro:securepassword@postgres:5432/shiftpro
SESSION_SECRET=$(openssl rand -base64 32)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-secret
GOOGLE_CALLBACK_URL=https://yourdomain.com/auth/google/callback
```

### Step 4: Create Docker Compose File

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: shiftpro-db
    restart: always
    environment:
      POSTGRES_DB: shiftpro
      POSTGRES_USER: shiftpro
      POSTGRES_PASSWORD: ${DB_PASSWORD:-securepassword}
      POSTGRES_INITDB_ARGS: "--encoding=UTF8 --locale=C"
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./backups:/backups
    networks:
      - shiftpro-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U shiftpro -d shiftpro"]
      interval: 10s
      timeout: 5s
      retries: 5
    ports:
      - "5432:5432"

  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: shiftpro-app
    restart: always
    environment:
      NODE_ENV: ${NODE_ENV:-production}
      DATABASE_URL: postgresql://shiftpro:${DB_PASSWORD:-securepassword}@postgres:5432/shiftpro
      PORT: 3000
      APP_URL: ${APP_URL}
      VITE_API_URL: ${VITE_API_URL}
      SESSION_SECRET: ${SESSION_SECRET}
      SMTP_HOST: ${SMTP_HOST}
      SMTP_PORT: ${SMTP_PORT}
      SMTP_USER: ${SMTP_USER}
      SMTP_PASS: ${SMTP_PASS}
      SMTP_FROM_EMAIL: ${SMTP_FROM_EMAIL}
      GOOGLE_CLIENT_ID: ${GOOGLE_CLIENT_ID}
      GOOGLE_CLIENT_SECRET: ${GOOGLE_CLIENT_SECRET}
      GOOGLE_CALLBACK_URL: ${GOOGLE_CALLBACK_URL}
      CHARGEBEE_SITE: ${CHARGEBEE_SITE}
      CHARGEBEE_API_KEY: ${CHARGEBEE_API_KEY}
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - shiftpro-network
    expose:
      - "3000"
    labels:
      - "com.example.description=ShiftPro Application"

  nginx:
    image: nginx:alpine
    container_name: shiftpro-nginx
    restart: always
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./certs:/etc/nginx/certs:ro
      - ./www:/usr/share/nginx/html/acme:ro
    depends_on:
      - app
    networks:
      - shiftpro-network
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost/health"]
      interval: 30s
      timeout: 10s
      retries: 3

volumes:
  postgres_data:
    driver: local

networks:
  shiftpro-network:
    driver: bridge
```

### Step 5: Set Up SSL Certificate

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get certificate (standalone mode)
sudo certbot certonly --standalone \
  -d yourdomain.com \
  -d www.yourdomain.com \
  -m your-email@example.com \
  --agree-tos

# Copy to app directory
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem ./certs/cert.pem
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem ./certs/key.pem
sudo chown -R $USER:$USER ./certs
```

### Step 6: Configure Nginx

Create `nginx.conf`:

```nginx
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /var/run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for"';

    access_log /var/log/nginx/access.log main;

    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;
    client_max_body_size 100M;

    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript 
               application/json application/javascript application/xml+rss 
               application/rss+xml application/atom+xml image/svg+xml 
               text/x-component text/x-cross-domain-policy;

    # HTTP to HTTPS redirect
    server {
        listen 80;
        server_name yourdomain.com www.yourdomain.com;
        
        location /.well-known/acme-challenge/ {
            root /usr/share/nginx/html/acme;
        }
        
        location / {
            return 301 https://$server_name$request_uri;
        }
    }

    # HTTPS server
    server {
        listen 443 ssl http2;
        server_name yourdomain.com www.yourdomain.com;

        # SSL Configuration
        ssl_certificate /etc/nginx/certs/cert.pem;
        ssl_certificate_key /etc/nginx/certs/key.pem;
        ssl_protocols TLSv1.2 TLSv1.3;
        ssl_ciphers HIGH:!aNULL:!MD5;
        ssl_prefer_server_ciphers on;
        ssl_session_cache shared:SSL:10m;
        ssl_session_timeout 10m;

        # Security Headers
        add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header Referrer-Policy "strict-origin-when-cross-origin" always;
        add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;

        # Static files (cached)
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            proxy_pass http://app:3000;
            proxy_cache_valid 200 30d;
            proxy_cache_key "$scheme$request_method$host$request_uri";
            add_header Cache-Control "public, immutable";
            add_header X-Cache-Status $upstream_cache_status;
        }

        # API routes
        location /api/ {
            proxy_pass http://app:3000;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection 'upgrade';
            proxy_set_header Host $host;
            proxy_cache_bypass $http_upgrade;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_buffering off;
            proxy_request_buffering off;
        }

        # WebSocket support (if needed for real-time features)
        location /ws {
            proxy_pass http://app:3000;
            proxy_http_version 1.1;
            proxy_set_header Upgrade $http_upgrade;
            proxy_set_header Connection "Upgrade";
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_read_timeout 3600s;
            proxy_send_timeout 3600s;
        }

        # Health check endpoint
        location /health {
            access_log off;
            return 200 "healthy\n";
            add_header Content-Type text/plain;
        }

        # Root and SPA fallback
        location / {
            proxy_pass http://app:3000;
            proxy_http_version 1.1;
            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
        }

        # Deny access to sensitive files
        location ~ /\. {
            deny all;
            access_log off;
            log_not_found off;
        }
    }
}
```

### Step 7: Start Services

```bash
# Build and start containers
docker-compose up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f app

# Run database migrations
docker-compose exec app npm run db:push

# Verify it's working
curl https://yourdomain.com
```

### Step 8: Set Up Auto-Renewal for SSL

```bash
# Create renewal hook script
sudo tee /etc/letsencrypt/renewal-hooks/post/docker-renew.sh > /dev/null <<EOF
#!/bin/bash
cd /opt/shiftpro
cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem ./certs/cert.pem
cp /etc/letsencrypt/live/yourdomain.com/privkey.pem ./certs/key.pem
docker-compose exec -T nginx nginx -s reload
EOF

sudo chmod +x /etc/letsencrypt/renewal-hooks/post/docker-renew.sh

# Test renewal (dry run)
sudo certbot renew --dry-run

# Set up cron job for auto-renewal
sudo crontab -e
# Add: 0 3 * * * certbot renew --quiet
```

## Option 2: Manual Deployment (Node.js + PostgreSQL + Nginx)

### Step 1: Install Software

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js
curl -sL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install nodejs -y

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib -y

# Install Nginx
sudo apt install nginx -y

# Install PM2 (process manager)
sudo npm install -g pm2
```

### Step 2: Configure PostgreSQL

```bash
# Connect to PostgreSQL
sudo -u postgres psql

# Create database and user
CREATE DATABASE shiftpro;
CREATE USER shiftpro WITH ENCRYPTED PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE shiftpro TO shiftpro;
\q
```

### Step 3: Deploy Application

```bash
# Clone repository
sudo mkdir -p /opt/shiftpro
cd /opt/shiftpro
sudo git clone <your-repo-url> .

# Set permissions
sudo chown -R ubuntu:ubuntu /opt/shiftpro

# Install dependencies
npm ci --production

# Build
npm run build

# Create .env.production
nano .env.production
# Add configuration (see earlier section)

# Run migrations
npm run db:push

# Start with PM2
pm2 start dist/index.js --name "shiftpro" --env production
pm2 save
pm2 startup
```

### Step 4: Configure Nginx

```bash
# Remove default config
sudo rm /etc/nginx/sites-enabled/default

# Create shiftpro config
sudo tee /etc/nginx/sites-available/shiftpro > /dev/null <<'EOF'
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
EOF

# Enable site
sudo ln -s /etc/nginx/sites-available/shiftpro /etc/nginx/sites-enabled/

# Test config
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

## Monitoring & Maintenance

### View Application Logs

**Docker:**
```bash
docker-compose logs -f app
docker-compose logs -f postgres
```

**Manual:**
```bash
pm2 logs shiftpro
pm2 monit
```

### Database Backup

**Docker:**
```bash
docker-compose exec postgres pg_dump -U shiftpro shiftpro > backup-$(date +%Y%m%d).sql
```

**Manual:**
```bash
sudo -u postgres pg_dump shiftpro > backup-$(date +%Y%m%d).sql
```

### Database Restore

```bash
docker-compose exec -T postgres psql -U shiftpro shiftpro < backup-20240101.sql
```

### Monitor Disk Space

```bash
df -h
du -sh /opt/shiftpro
du -sh /var/lib/postgresql/data
```

### Update Application

```bash
cd /opt/shiftpro

# Pull latest code
git pull origin main

# Install new dependencies
npm ci

# Build
npm run build

# For Docker
docker-compose up -d --build

# For Manual
pm2 restart shiftpro
```

## Troubleshooting

### Ports Already in Use

```bash
# Find what's using port 80/443
sudo lsof -i :80
sudo lsof -i :443

# Kill process
sudo kill -9 <PID>
```

### SSL Certificate Issues

```bash
# Check certificate expiry
openssl x509 -enddate -noout -in /etc/letsencrypt/live/yourdomain.com/cert.pem

# Force renewal
sudo certbot renew --force-renewal
```

### Database Connection Error

```bash
# Test PostgreSQL connection
psql -h localhost -U shiftpro -d shiftpro

# Check PostgreSQL logs
sudo journalctl -u postgresql -n 50
```

### Application Won't Start

```bash
# Check logs
docker-compose logs app
# or
pm2 logs shiftpro

# Check environment variables
cat .env.production

# Verify database migrations
npm run db:push
```

## Security Checklist

- [ ] Database credentials are strong and unique
- [ ] SESSION_SECRET is a long random string
- [ ] HTTPS is enforced (HTTP → HTTPS redirect)
- [ ] SSL certificate is valid and auto-renews
- [ ] Firewall allows only necessary ports (80, 443, 22)
- [ ] SSH uses key-based authentication
- [ ] Regular backups are scheduled
- [ ] Log files are monitored
- [ ] Failed login attempts are tracked
- [ ] Application updates are tested before deployment
- [ ] Sensitive data is not logged
- [ ] CORS is configured to trusted origins only

## Performance Optimization

- Use CDN for static assets
- Enable gzip compression (already configured in Nginx)
- Configure application caching
- Monitor database query performance
- Set up load balancing for high traffic
- Use read replicas for large databases

## Cost Estimation

| Component | Estimated Cost |
|-----------|---|
| VPS (1-2GB RAM) | $5-15/month |
| Domain | $10-15/year |
| SSL Certificate | Free (Let's Encrypt) |
| Backups Storage | $0-5/month |
| **Total** | **$5-20/month** |

## Support Resources

- ShiftPro Documentation: See `LOCALHOST_POSTGRES_SETUP.md`
- Code Changes Summary: See `CHANGES_SUMMARY.md`
- Docker Documentation: https://docs.docker.com
- PostgreSQL Documentation: https://www.postgresql.org/docs
- Nginx Documentation: https://nginx.org/en/docs
- Node.js Best Practices: https://nodejs.org/en/docs/guides

---

**Congratulations!** Your ShiftPro application is now ready for self-hosting. 🚀
