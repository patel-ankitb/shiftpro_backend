# ShiftPro Docker Compose Production Deployment

This guide explains how to deploy ShiftPro using Docker Hub images with external PostgreSQL.

## Prerequisites

- Docker and Docker Compose installed on Ubuntu server
- External PostgreSQL database already running
- Docker Hub account with access to the images
- Domain name (optional, for production)

## Image Tags

The docker-compose file expects images from Docker Hub:
- Frontend: `${DOCKER_REGISTRY}/shiftpro-frontend:${IMAGE_TAG}`
- Backend: `${DOCKER_REGISTRY}/shiftpro-backend:${IMAGE_TAG}`

Example: `viralvariance/shiftpro-frontend:latest`

## Setup Instructions

### 1. Pull Images from Docker Hub

```bash
# Login to Docker Hub (if images are private)
docker login

# Pull frontend image
docker pull viralvariance/shiftpro-frontend:latest

# Pull backend image
docker pull viralvariance/shiftpro-backend:latest
```

### 2. Create Environment File

```bash
# Copy the example environment file
cp .env.docker .env

# Edit with your actual values
nano .env
```

**Required variables:**
```bash
DOCKER_REGISTRY=viralvariance
IMAGE_TAG=latest
DATABASE_URL=postgresql://user:password@your-db-server:5432/shiftpro
```

### 3. Deploy with Docker Compose

```bash
# Start services
docker-compose -f docker-compose.prod.yml up -d

# Verify services are running
docker-compose -f docker-compose.prod.yml ps

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### 4. Verify Deployment

```bash
# Check frontend
curl http://localhost

# Check backend API
curl http://localhost:5000

# Check specific endpoint
curl http://localhost:5000/api/health
```

## Environment Variables

### Docker Hub Configuration
| Variable | Description | Example |
|----------|-------------|---------|
| `DOCKER_REGISTRY` | Docker Hub username | `viralvariance` |
| `IMAGE_TAG` | Image tag version | `latest` or `v1.0.0` |

### Database
| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |

### Application
| Variable | Description | Default |
|----------|-------------|---------|
| `APP_URL` | Application URL | `http://localhost` |
| `LOG_LEVEL` | Logging level | `info` |
| `NODE_ENV` | Environment | `production` |

### Chargebee (Optional)
| Variable | Description |
|----------|-------------|
| `CHARGEBEE_SITE` | Chargebee site name |
| `CHARGEBEE_API_KEY` | Chargebee API key |
| `CHARGEBEE_WEBHOOK_TOKEN` | Webhook secret token |

### SMTP (Optional)
| Variable | Description |
|----------|-------------|
| `SMTP_HOST` | SMTP server hostname |
| `SMTP_PORT` | SMTP port (usually 587) |
| `SMTP_USER` | SMTP username/email |
| `SMTP_PASSWORD` | SMTP password |
| `SMTP_FROM_EMAIL` | From email address |

### OAuth (Optional)
| Variable | Description |
|----------|-------------|
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `GOOGLE_CALLBACK_URL` | OAuth callback URL |

### Stripe (Optional)
| Variable | Description |
|----------|-------------|
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `STRIPE_PUBLISHABLE_KEY` | Stripe publishable key |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook secret |

## Common Commands

### View Status
```bash
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs -f frontend
docker-compose -f docker-compose.prod.yml logs -f backend
```

### Stop Services
```bash
docker-compose -f docker-compose.prod.yml stop
```

### Restart Services
```bash
docker-compose -f docker-compose.prod.yml restart
```

### Remove Containers
```bash
docker-compose -f docker-compose.prod.yml down
```

### Pull Latest Images
```bash
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d
```

## Production Deployment (with Nginx Reverse Proxy)

For production with SSL/HTTPS, add an Nginx reverse proxy on the host:

### Install Nginx
```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx
```

### Create Nginx Configuration
Create `/etc/nginx/sites-available/shiftpro`:

```nginx
upstream shiftpro_frontend {
    server localhost:80;
}

upstream shiftpro_backend {
    server localhost:5000;
}

server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com www.your-domain.com;

    ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    client_max_body_size 100M;

    location / {
        proxy_pass http://shiftpro_frontend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Enable SSL
```bash
# Setup SSL certificate
sudo certbot certonly --nginx -d your-domain.com -d www.your-domain.com

# Enable site
sudo ln -s /etc/nginx/sites-available/shiftpro /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

## Systemd Service (Auto-start on Boot)

Create `/etc/systemd/system/shiftpro-docker.service`:

```ini
[Unit]
Description=ShiftPro Docker Compose Application
After=docker.service network-online.target
Wants=network-online.target

[Service]
Type=oneshot
WorkingDirectory=/home/shiftpro/shiftpro
ExecStart=/usr/local/bin/docker-compose -f docker-compose.prod.yml up -d
ExecStop=/usr/local/bin/docker-compose -f docker-compose.prod.yml down
RemainAfterExit=yes
User=root

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable shiftpro-docker
sudo systemctl start shiftpro-docker
```

## Monitoring & Logs

### Real-time Logs
```bash
docker-compose -f docker-compose.prod.yml logs -f
docker-compose -f docker-compose.prod.yml logs -f backend --tail 100
```

### Container Stats
```bash
docker stats
```

### Health Status
```bash
docker-compose -f docker-compose.prod.yml ps
```

## Troubleshooting

### Images Not Found
```bash
# Ensure you're logged into Docker Hub
docker login

# Pull images manually
docker pull viralvariance/shiftpro-frontend:latest
docker pull viralvariance/shiftpro-backend:latest
```

### Container Failed to Start
```bash
# Check logs
docker-compose -f docker-compose.prod.yml logs backend

# Common issues:
# - DATABASE_URL not set or incorrect
# - Port 80 or 5000 already in use
# - Insufficient disk space
```

### Cannot Connect to Database
```bash
# Verify DATABASE_URL format
echo $DATABASE_URL

# Test connection from container
docker-compose -f docker-compose.prod.yml exec backend node -e "console.log(process.env.DATABASE_URL)"

# Check database is accessible from server
psql "postgresql://user:password@your-db-server:5432/shiftpro"
```

### API Endpoints Not Working
```bash
# Test backend directly
curl -v http://localhost:5000/api/health

# Check if backend is healthy
docker-compose -f docker-compose.prod.yml ps backend
```

## Backup & Maintenance

### Backup Database
```bash
# Create backup from external PostgreSQL
pg_dump "postgresql://user:password@your-db-server:5432/shiftpro" > backup.sql
```

### View Container Logs
```bash
# Save logs to file
docker-compose -f docker-compose.prod.yml logs > shiftpro.log
```

## Support

For issues, check:
1. Docker logs: `docker-compose -f docker-compose.prod.yml logs -f`
2. Database connectivity
3. Environment variables in `.env` file
4. Port availability (80, 5000)
