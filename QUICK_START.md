# ⚡ Quick Start - 5 Minute Setup

## For Localhost PostgreSQL

### Step 1: Install Dependencies (1 min)
```bash
npm install
```

### Step 2: Start PostgreSQL (2 min)

**Option A: Docker (Easiest)**
```bash
docker run --name postgres-shiftpro \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=shiftpro \
  -p 5432:5432 \
  -d postgres:16-alpine
```

**Option B: Windows - Download & Install**
https://www.postgresql.org/download/windows/

Then:
```bash
createdb -U postgres shiftpro
```

**Option C: macOS**
```bash
brew install postgresql@16
createdb -U postgres shiftpro
```

**Option D: Linux**
```bash
sudo apt-get install postgresql
sudo -u postgres createdb shiftpro
```

### Step 3: Configure Database (1 min)
```bash
# Edit .env file
# Change this line:
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/shiftpro

# Save and close
```

### Step 4: Initialize Database (1 min)
```bash
npm run db:push
```

### Step 5: Start Development Server (1 min)
```bash
npm run dev
```

**Done! ✅ Open http://localhost:3000**

---

## For Self-Hosting on Your Server

### Step 1: Get a VPS (5 min)
- DigitalOcean ($5/month)
- Linode ($5/month)  
- Hetzner ($3/month)

### Step 2: Point Your Domain (2 min)
Update DNS A record to your server IP

### Step 3: SSH into Server (1 min)
```bash
ssh root@your_server_ip
```

### Step 4: Install Docker (3 min)
```bash
curl -fsSL https://get.docker.com | sh
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

### Step 5: Clone Your Repository (2 min)
```bash
sudo mkdir -p /opt/shiftpro
cd /opt/shiftpro
sudo git clone <your-repo> .
sudo chown -R $USER:$USER /opt/shiftpro
```

### Step 6: Configure Production Environment (3 min)
```bash
cp .env.production.example .env.production
nano .env.production

# Update these key values:
# APP_URL=https://yourdomain.com
# DATABASE_URL=postgresql://shiftpro:password@postgres:5432/shiftpro
# SESSION_SECRET=<generate with: openssl rand -base64 32>
# SMTP_USER=your-email@gmail.com
# SMTP_PASS=your-app-password

# Save: Ctrl+X, then Y, then Enter
```

### Step 7: Get SSL Certificate (5 min)
```bash
sudo apt update
sudo apt install certbot -y
sudo certbot certonly --standalone -d yourdomain.com

# Copy certificates
mkdir -p certs
sudo cp /etc/letsencrypt/live/yourdomain.com/fullchain.pem ./certs/cert.pem
sudo cp /etc/letsencrypt/live/yourdomain.com/privkey.pem ./certs/key.pem
sudo chown -R $USER:$USER ./certs
```

### Step 8: Start Services (2 min)
```bash
docker-compose up -d
```

### Step 9: Run Database Migrations (1 min)
```bash
docker-compose exec app npm run db:push
```

### Step 10: Verify (1 min)
```bash
# Check services
docker-compose ps

# Check logs
docker-compose logs -f app

# Test in browser: https://yourdomain.com
```

**Done! ✅ Your ShiftPro is live!**

---

## Troubleshooting

### PostgreSQL Won't Connect
```bash
# Check if running
docker ps | grep postgres

# Check connection
psql -U postgres -h localhost
```

### Port Already in Use
```bash
# Find what's using it
lsof -i :5432

# Kill it
kill -9 <PID>
```

### Docker Issues
```bash
# Check status
docker-compose logs postgres

# Restart
docker-compose restart postgres
```

### Migration Failed
```bash
# Check database exists
docker-compose exec postgres psql -U shiftpro -d shiftpro -c "SELECT 1"

# Re-run migrations
docker-compose exec app npm run db:push
```

### Can't Access Website
```bash
# Check app is running
docker-compose logs app

# Check nginx
docker-compose logs nginx

# Test locally
curl -I http://localhost:3000
```

---

## Environment Variables Reference

### Minimum Required
```env
NODE_ENV=production
APP_URL=https://yourdomain.com
DATABASE_URL=postgresql://user:pass@localhost:5432/shiftpro
SESSION_SECRET=your-random-32-char-string
```

### For Email
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM_EMAIL=noreply@yourdomain.com
```

### For Google OAuth
```env
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx
GOOGLE_CALLBACK_URL=https://yourdomain.com/auth/google/callback
```

---

## Useful Commands

### Local Development
```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run db:push      # Run migrations
npm run check        # Check TypeScript
```

### Docker Production
```bash
docker-compose up -d             # Start services
docker-compose down              # Stop services
docker-compose logs -f app       # View logs
docker-compose exec app npm run db:push  # Run migrations
docker-compose restart app       # Restart app
```

### Database Operations
```bash
# Backup
docker-compose exec postgres pg_dump -U shiftpro shiftpro > backup.sql

# Restore
docker-compose exec -T postgres psql -U shiftpro shiftpro < backup.sql

# Connect
docker-compose exec postgres psql -U shiftpro -d shiftpro
```

---

## Verification Checklist

- [ ] `npm install` works
- [ ] PostgreSQL running
- [ ] `npm run db:push` succeeds
- [ ] `npm run dev` starts without errors
- [ ] http://localhost:3000 loads
- [ ] Can log in
- [ ] Can create shifts/employees
- [ ] Emails send (if SMTP configured)
- [ ] Build succeeds: `npm run build`
- [ ] Docker services healthy: `docker-compose ps`

---

## Next Steps

1. **Try locally first** (~10 minutes)
   - Follow "For Localhost PostgreSQL" above
   - Test all features work
   
2. **When ready to deploy** (~45 minutes)
   - Follow "For Self-Hosting" above
   - Point domain to server
   
3. **Configure optional features**
   - Set up email notifications (SMTP)
   - Set up Google OAuth
   - Set up billing (Chargebee/Stripe)

4. **Set up monitoring**
   - Monitor logs: `docker-compose logs -f app`
   - Monitor disk space: `df -h`
   - Set up automated backups

---

## Support

- **Setup issues?** → `LOCALHOST_POSTGRES_SETUP.md`
- **Deployment issues?** → `SELF_HOSTING_GUIDE.md`
- **Technical details?** → `CHANGES_SUMMARY.md`
- **Configuration help?** → `IMPLEMENTATION_CHECKLIST.md`

---

**You got this! 🚀 Start with `npm install` now!**
