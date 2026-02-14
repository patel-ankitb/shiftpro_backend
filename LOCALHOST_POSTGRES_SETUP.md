# ShiftPro: Localhost PostgreSQL & Self-Hosting Setup Guide

## Part 1: Switch from Neon to Localhost PostgreSQL

### 1.1 Change Database Configuration

Update your `.env` file:

```env
# OLD (NeonDB)
DATABASE_URL=postgresql://neon_user:password@ep-xxxxx.neon.tech/shiftpro?sslmode=require

# NEW (Localhost)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/shiftpro
```

### 1.2 Update Code - db.ts

The main change is in [server/db.ts](server/db.ts). Replace the Neon-specific imports with standard PostgreSQL driver:

**CHANGE FROM:**
```typescript
import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import ws from "ws";

neonConfig.webSocketConstructor = ws;
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });
```

**CHANGE TO:**
```typescript
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from "@shared/schema";
import dotenv from 'dotenv';

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Example: postgresql://postgres:password@localhost:5432/shiftpro",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const db = drizzle({ client: pool, schema });
```

### 1.3 Update Dependencies

You need to replace the Neon package with standard PostgreSQL driver:

```bash
# Remove Neon
npm uninstall @neondatabase/serverless

# Install pg driver
npm install pg
npm install -D @types/pg
```

Your package.json will change from:
- `"@neondatabase/serverless": "^0.10.4"` → REMOVED
- Add: `"pg": "^8.11.0"` (or latest version)
- Add in devDependencies: `"@types/pg": "^8.10.0"`

### 1.4 Update drizzle.config.ts

No changes needed if using the current config - it already supports PostgreSQL. Just ensure DATABASE_URL is set correctly.

### 1.5 Setup PostgreSQL Locally

**Option A: Using Docker**
```bash
docker run --name postgres-shiftpro \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=shiftpro \
  -p 5432:5432 \
  -d postgres:16-alpine
```

**Option B: Install PostgreSQL locally**
- **Windows:** Download from https://www.postgresql.org/download/windows/
- **Linux:** `sudo apt-get install postgresql`
- **macOS:** `brew install postgresql@16`

After installation:
```bash
createdb -U postgres shiftpro
```

### 1.6 Run Database Migrations

Once PostgreSQL is running:

```bash
# Push schema to database
npm run db:push

# Or for production
NODE_ENV=production npm run db:push
```

### 1.7 Development Server

Start your app with the new localhost database:

```bash
# Terminal 1: Start PostgreSQL (if using Docker)
docker start postgres-shiftpro

# Terminal 2: Start your app
npm run dev
```

---

## Part 2: Self-Hosting on Your Own Server

### 2.1 Architecture for Self-Hosting

Your app currently has:
- **Frontend:** React/Vite (static files)
- **Backend:** Express.js server
- **Database:** PostgreSQL
- **Authentication:** Local + Google OAuth
- **External Services:** Chargebee, SMTP, Google OAuth, Xero/MYOB

All of these **can be self-hosted** except external APIs (which are called from your server).

### 2.2 Code Changes Required for Self-Hosting

#### No Major Changes Needed!
Your codebase is already **hosting-agnostic** because:

1. ✅ **Database:** PostgreSQL connection via `DATABASE_URL` env var
2. ✅ **Static Files:** Express serves them from `dist/` (already configured)
3. ✅ **Environment Variables:** All config via `.env` file
4. ✅ **No Replit Dependencies:** Already removed/optional
5. ✅ **Port Configuration:** Via `PORT` env var

#### Minimal Changes for Production:

1. **server/index.ts** - Already has production handling, but verify:

```typescript
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Ensure secure cookies in production
app.use(session({
  secret: process.env.SESSION_SECRET || "shiftpro-secret-key",
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: NODE_ENV === "production", // HTTPS only in production
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000,
    sameSite: 'strict' // Add this for CSRF protection
  },
}));
```

2. **CORS Configuration** - Add to [server/index.ts](server/index.ts) after line 12:

```typescript
import cors from 'cors';

app.use(cors({
  origin: process.env.APP_URL || 'http://localhost:3000',
  credentials: true,
}));
```

Install CORS:
```bash
npm install cors
npm install -D @types/cors
```

3. **API Base URL** - Ensure client uses dynamic API URL in [client/src/utils.ts](client/src/utils.ts):

```typescript
// Instead of hardcoded localhost
const API_BASE = process.env.VITE_API_URL || 'http://localhost:3000';

export const apiClient = {
  baseURL: API_BASE,
  // ... rest of config
};
```

Update [client/src/.env.example](.env.example) or [vite.config.ts](vite.config.ts):

```typescript
export default defineConfig({
  define: {
    __API_URL__: JSON.stringify(process.env.VITE_API_URL || 'http://localhost:3000'),
  },
  // ... rest of config
});
```

### 2.3 Environment Variables for Self-Hosting

Create `.env.production` with these essentials:

```env
# App Configuration
NODE_ENV=production
PORT=3000
APP_URL=https://yourdomain.com
VITE_API_URL=https://yourdomain.com

# Database
DATABASE_URL=postgresql://shiftpro_user:secure_password@localhost:5432/shiftpro

# Session
SESSION_SECRET=generate-a-long-random-string-here

# SMTP (for email notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com

# Google OAuth (Optional)
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_CALLBACK_URL=https://yourdomain.com/auth/google/callback

# Chargebee (Optional - for billing)
CHARGEBEE_SITE=your-site
CHARGEBEE_API_KEY=your-api-key
CHARGEBEE_WEBHOOK_TOKEN=webhook-token

# Stripe (if using instead of Chargebee)
STRIPE_SECRET_KEY=sk_live_xxxxx
STRIPE_PUBLISHABLE_KEY=pk_live_xxxxx
```

### 2.4 Production Build & Deployment

#### Build for Production:
```bash
npm run build
```

This creates optimized files in `/dist` folder:
- `dist/index.js` - Backend server
- `dist/client/` - Frontend React app (static files)

#### Run Production Server:
```bash
# Using Node directly
NODE_ENV=production node dist/index.js

# Or with process manager (PM2)
npm install -g pm2
pm2 start dist/index.js --name "shiftpro" --env production
```

#### With Docker (Recommended):

Your existing [Dockerfile](Dockerfile) is already production-ready! Just build:

```bash
docker build -t shiftpro:latest .
docker run -d \
  --name shiftpro \
  -p 80:3000 \
  --env-file .env.production \
  --restart always \
  shiftpro:latest
```

### 2.5 Docker Compose Setup for Self-Hosting

Create [docker-compose.prod.yml](docker-compose.prod.yml):

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:16-alpine
    container_name: shiftpro-db
    environment:
      POSTGRES_DB: shiftpro
      POSTGRES_USER: shiftpro_user
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - shiftpro-net
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U shiftpro_user"]
      interval: 10s
      timeout: 5s
      retries: 5

  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: shiftpro-app
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
      DATABASE_URL: postgresql://shiftpro_user:${DB_PASSWORD}@postgres:5432/shiftpro
      SESSION_SECRET: ${SESSION_SECRET}
      SMTP_HOST: ${SMTP_HOST}
      SMTP_PORT: ${SMTP_PORT}
      SMTP_USER: ${SMTP_USER}
      SMTP_PASS: ${SMTP_PASS}
    depends_on:
      postgres:
        condition: service_healthy
    networks:
      - shiftpro-net
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    container_name: shiftpro-nginx
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./certs:/etc/nginx/certs:ro
    depends_on:
      - app
    networks:
      - shiftpro-net
    restart: unless-stopped

volumes:
  postgres_data:

networks:
  shiftpro-net:
    driver: bridge
```

#### Run with Docker Compose:
```bash
# Set environment variables
export DB_PASSWORD=your-secure-password
export SESSION_SECRET=your-session-secret

# Start services
docker-compose -f docker-compose.prod.yml up -d

# Run migrations
docker-compose -f docker-compose.prod.yml exec app npm run db:push
```

### 2.6 Nginx Reverse Proxy Setup

Update [nginx.conf](nginx.conf) for production:

```nginx
upstream app {
    server app:3000;
}

server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    
    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    # SSL Certificates (use Let's Encrypt with Certbot)
    ssl_certificate /etc/nginx/certs/cert.pem;
    ssl_certificate_key /etc/nginx/certs/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css text/xml text/javascript 
               application/x-javascript application/xml+rss 
               application/json application/javascript;

    # Static files
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://app;
        proxy_cache_valid 200 30d;
        add_header Cache-Control "public, immutable";
    }

    # API routes
    location /api/ {
        proxy_pass http://app;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Root and SPA fallback
    location / {
        proxy_pass http://app;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 2.7 SSL/TLS Certificates

**Using Let's Encrypt (Free):**

```bash
# Install Certbot
sudo apt-get install certbot python3-certbot-nginx

# Get certificate
sudo certbot certonly --standalone -d yourdomain.com -d www.yourdomain.com

# Certificates will be in: /etc/letsencrypt/live/yourdomain.com/
# Mount to Docker: -v /etc/letsencrypt:/etc/nginx/certs:ro
```

### 2.8 Deployment Checklist

- [ ] Database URL points to your PostgreSQL instance
- [ ] SESSION_SECRET is a long random string
- [ ] SMTP credentials configured for email
- [ ] Google OAuth redirects updated to your domain
- [ ] Chargebee/Stripe keys added if using billing
- [ ] Domain DNS points to your server IP
- [ ] SSL certificate installed
- [ ] Nginx reverse proxy configured
- [ ] Build tested locally: `npm run build`
- [ ] Migrations run: `npm run db:push`
- [ ] Health check: `curl https://yourdomain.com`

### 2.9 Common Self-Hosting Platforms

**Option 1: VPS (Recommended)**
- DigitalOcean ($5-12/month)
- Linode ($5+/month)
- Hetzner ($3+/month)
- Vultr ($5+/month)

**Option 2: Kubernetes**
- DigitalOcean Kubernetes ($6-12/month)
- AWS EKS (more expensive)
- Google Cloud GKE (more expensive)

**Option 3: Traditional Hosting**
- Any Linux VPS with SSH access
- Even cheaper: shared hosting (if supporting Node.js)

**Steps for any VPS:**
1. SSH into server
2. Install Docker and Docker Compose
3. Clone your repo
4. Run `docker-compose -f docker-compose.prod.yml up -d`
5. Point domain DNS to server IP
6. Set up SSL with Let's Encrypt

### 2.10 Monitoring & Maintenance

```bash
# View logs
docker-compose -f docker-compose.prod.yml logs -f app

# Database backups
docker-compose -f docker-compose.prod.yml exec postgres \
  pg_dump -U shiftpro_user shiftpro > backup-$(date +%Y%m%d).sql

# Update application
git pull
npm run build
docker-compose -f docker-compose.prod.yml up -d --build
```

---

## Summary of Changes

### For Localhost PostgreSQL:
1. Update `.env` with localhost database URL
2. Replace `@neondatabase/serverless` with `pg` package in package.json
3. Update [server/db.ts](server/db.ts) to use standard PostgreSQL driver
4. Install PostgreSQL locally or use Docker
5. Run `npm run db:push` to set up schema

### For Self-Hosting:
1. Add CORS configuration
2. Ensure environment variables are used correctly
3. Build with `npm run build`
4. Use Docker for easy deployment
5. Set up Nginx reverse proxy
6. Configure SSL/TLS certificates
7. Deploy to any VPS/server with Docker support

**No major architectural changes needed** - your app is already designed for this! ✅
