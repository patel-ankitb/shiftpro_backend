# Quick Reference: Changes Made for Localhost PostgreSQL & Self-Hosting

## Files Modified

### 1. [server/db.ts](server/db.ts)
**What changed:** Switched from Neon serverless PostgreSQL to standard PostgreSQL driver
- ❌ Removed: `@neondatabase/serverless` imports and `neonConfig.webSocketConstructor`
- ✅ Added: `pg` driver import and standard connection pooling
- ✅ Updated: Error message to show example PostgreSQL connection string

### 2. [package.json](package.json)
**What changed:** Updated dependencies for PostgreSQL support
- ❌ Removed: `@neondatabase/serverless: ^0.10.4`
- ✅ Added: 
  - `cors: ^2.8.5` (for self-hosting with proper origin handling)
  - `pg: ^8.11.0` (PostgreSQL driver)
- ✅ Added to devDependencies:
  - `@types/cors: ^2.8.17`
  - `@types/pg: ^8.10.0`

### 3. [server/index.ts](server/index.ts)
**What changed:** Added CORS middleware for self-hosting support
- ✅ Added: `import cors from "cors"`
- ✅ Added: CORS middleware configuration that respects `APP_URL` environment variable
```typescript
app.use(cors({
  origin: process.env.APP_URL || 'http://localhost:3000',
  credentials: true,
}));
```

### 4. [server/routes.ts](server/routes.ts)
**What changed:** Enhanced session security for production environments
- ✅ Added: `sameSite: "strict"` to cookie configuration for CSRF protection
- This ensures cookies are only sent to same-origin requests in production

### 5. [.env.production.example](.env.production.example)
**New file:** Complete environment configuration template for production/self-hosting
- Contains all necessary environment variables for self-hosted deployments
- Includes helpful comments for each section
- Ready to copy and customize for your server

## Summary of Changes by Use Case

### For Localhost PostgreSQL Only:
1. Update `.env` with: `DATABASE_URL=postgresql://postgres:password@localhost:5432/shiftpro`
2. Run: `npm install`
3. Run: `npm run db:push`
4. Start: `npm run dev`

### For Self-Hosting on Your Server:
1. Run: `npm install` (includes new cors and pg packages)
2. Ensure all environment variables are set in `.env.production`
3. Build: `npm run build`
4. Run: `NODE_ENV=production node dist/index.js`
5. Or use Docker: `docker build -t shiftpro . && docker run -p 80:3000 --env-file .env.production shiftpro`

## Environment Variables You Need

### Minimum Required:
```env
NODE_ENV=production
DATABASE_URL=postgresql://user:password@localhost:5432/shiftpro
SESSION_SECRET=your-random-session-secret
APP_URL=https://yourdomain.com
```

### Recommended for Production:
```env
VITE_API_URL=https://yourdomain.com
SMTP_HOST=smtp.gmail.com
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SESSION_SECRET=crypto.randomBytes(32).toString('hex')
```

## Next Steps

1. **Install new packages:**
   ```bash
   npm install
   ```

2. **Set up PostgreSQL:**
   - Option A: Docker - `docker run --name postgres-shiftpro -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=shiftpro -p 5432:5432 -d postgres:16-alpine`
   - Option B: Local install - https://www.postgresql.org/download/

3. **Configure environment:**
   ```bash
   cp .env.example .env
   # Update .env with your PostgreSQL connection details
   ```

4. **Run migrations:**
   ```bash
   npm run db:push
   ```

5. **Test locally:**
   ```bash
   npm run dev
   # Should connect to localhost PostgreSQL without issues
   ```

6. **For self-hosting:**
   ```bash
   cp .env.production.example .env.production
   # Update all values for your production server
   npm run build
   NODE_ENV=production node dist/index.js
   ```

## No Breaking Changes! ✅

- All existing code works without modification
- Authentication (local, Google OAuth) continues to work
- Database schema is identical
- All migrations remain compatible
- Drizzle ORM configuration unchanged
- API routes unchanged

## Verification Commands

```bash
# Test database connection
npm run db:push

# Build for production
npm run build

# Check for TypeScript errors
npm run check

# Verify new packages installed
npm list cors pg

# Test CORS configuration (should show cors middleware in logs)
npm run dev
```

## Troubleshooting

**Error: "Cannot find module 'pg'"**
- Run: `npm install pg`

**Error: "Cannot find module 'cors'"**
- Run: `npm install cors`

**Connection refused on localhost:5432**
- Ensure PostgreSQL is running
- Check database credentials in `.env`
- Verify PostgreSQL is listening on port 5432

**CORS errors in browser**
- Check `APP_URL` environment variable matches your domain
- Verify `credentials: true` is set in CORS config
- Frontend API calls should use relative paths or exact domain match

**Session not persisting**
- Ensure `SESSION_SECRET` is set (should be long random string)
- Check cookie settings in browser (cookies enabled, not in private mode)
- Verify `sameSite` is appropriate for your setup
