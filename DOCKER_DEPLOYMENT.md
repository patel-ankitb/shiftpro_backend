# ShiftPro Docker Deployment Guide

## Quick Start

### Prerequisites
- Docker and Docker Compose installed on Ubuntu server
- Git repository cloned
- Environment variables configured

### Installation Steps

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd shiftpro
```

2. **Configure environment variables**
```bash
cp .env.example .env
# Edit .env with your actual values
nano .env
```

3. **Build and run with Docker Compose**
```bash
docker-compose up -d
```

4. **Verify the application is running**
```bash
docker-compose ps
curl http://localhost:5000
```

## Manual Build & Run

### Build the Docker image
```bash
docker build -t shiftpro:latest .
```

### Run the container
```bash
docker run -d \
  --name shiftpro-app \
  -p 5000:5000 \
  --env-file .env \
  shiftpro:latest
```

## Docker Compose Services

### Starting Services
```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d shiftpro
docker-compose up -d postgres
```

### Stopping Services
```bash
# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

### Viewing Logs
```bash
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f shiftpro
docker-compose logs -f postgres

# View last 100 lines
docker-compose logs --tail=100
```

## Database Management

### Run migrations
```bash
docker-compose exec shiftpro npm run db:push
```

### Access PostgreSQL shell
```bash
docker-compose exec postgres psql -U shiftpro_user -d shiftpro
```

### Backup database
```bash
docker-compose exec postgres pg_dump -U shiftpro_user -d shiftpro > backup.sql
```

### Restore database
```bash
docker-compose exec -T postgres psql -U shiftpro_user -d shiftpro < backup.sql
```

## Production Deployment

### 1. Ubuntu Server Setup
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Docker
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Add your user to docker group (optional)
sudo usermod -aG docker $USER
newgrp docker
```

### 2. SSL/HTTPS Setup with Nginx

Create `/home/shiftpro/nginx.conf`:
```nginx
upstream shiftpro {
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
        proxy_pass http://shiftpro;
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
```

### 3. Install Nginx and SSL

```bash
sudo apt install -y nginx certbot python3-certbot-nginx

# Setup SSL certificate
sudo certbot certonly --nginx -d your-domain.com -d www.your-domain.com

# Copy nginx config
sudo cp nginx.conf /etc/nginx/sites-available/shiftpro
sudo ln -s /etc/nginx/sites-available/shiftpro /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default

# Test and reload
sudo nginx -t
sudo systemctl reload nginx
```

### 4. Create Systemd Service for Docker Compose

Create `/etc/systemd/system/shiftpro.service`:
```ini
[Unit]
Description=ShiftPro Docker Application
After=docker.service network-online.target
Wants=network-online.target

[Service]
Type=oneshot
WorkingDirectory=/home/shiftpro/shiftpro
ExecStart=/usr/local/bin/docker-compose up -d
ExecStop=/usr/local/bin/docker-compose down
RemainAfterExit=yes
User=root

[Install]
WantedBy=multi-user.target
```

### 5. Start and Enable Service
```bash
sudo systemctl daemon-reload
sudo systemctl enable shiftpro
sudo systemctl start shiftpro
```

## Monitoring

### Health Check
```bash
# Check service health
docker-compose ps

# Check application health
curl http://localhost:5000/api/health
```

### View Resource Usage
```bash
docker stats shiftpro
```

### Container Logs
```bash
docker-compose logs -f --tail 50
```

## Troubleshooting

### Check if ports are in use
```bash
sudo lsof -i :5000
sudo lsof -i :5432
```

### Rebuild without cache
```bash
docker-compose build --no-cache
docker-compose up -d
```

### Force recreate containers
```bash
docker-compose up -d --force-recreate
```

### View detailed logs
```bash
docker-compose logs -f shiftpro --timestamps
```

### Database connection issues
```bash
# Test database connection from app container
docker-compose exec shiftpro node -e "console.log(process.env.DATABASE_URL)"

# Test PostgreSQL connectivity
docker-compose exec shiftpro curl postgres:5432 -v
```

## Environment Variables Reference

| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| NODE_ENV | Environment type | Yes | production |
| DATABASE_URL | PostgreSQL connection string | Yes | postgresql://user:pass@host:5432/db |
| APP_URL | Application base URL | No | https://your-domain.com |
| CHARGEBEE_SITE | Chargebee site name | No | yoursite |
| CHARGEBEE_API_KEY | Chargebee API key | No | api_key_value |
| SMTP_HOST | SMTP server host | No | smtp.gmail.com |
| SMTP_PORT | SMTP server port | No | 587 |
| STRIPE_SECRET_KEY | Stripe secret key | No | sk_test_xxx |

## Maintenance Tasks

### Regular Backups
```bash
# Daily database backup
0 2 * * * docker-compose -f /home/shiftpro/shiftpro/docker-compose.yml exec -T postgres pg_dump -U shiftpro_user -d shiftpro > /backups/shiftpro_$(date +\%Y\%m\%d).sql
```

### Log Rotation
Docker automatically rotates logs. Configure in `/etc/docker/daemon.json`:
```json
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "10m",
    "max-file": "3"
  }
}
```

### Update Application
```bash
cd /home/shiftpro/shiftpro
git pull origin main
docker-compose build --no-cache
docker-compose up -d
```

## Support

For issues or questions, check:
1. Application logs: `docker-compose logs -f`
2. PostgreSQL logs: `docker-compose logs -f postgres`
3. Docker daemon logs: `journalctl -u docker -f`
