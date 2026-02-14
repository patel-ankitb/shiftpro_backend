# Build stage for the client (React app)
FROM node:20-alpine AS client-builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./
COPY tailwind.config.ts ./
COPY postcss.config.js ./
COPY vite.config.ts ./

# Install dependencies
RUN npm ci

# Copy client source
COPY client ./client
COPY server ./server
COPY shared ./shared
COPY migrations ./migrations

# Build the Vite client AND server bundle
RUN npm run build

# Final stage - production image
FROM node:20-alpine

WORKDIR /app

# Install dumb-init to handle signals properly
RUN apk add --no-cache dumb-init

# Set production environment
ENV NODE_ENV=production

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install production dependencies only
# RUN npm ci --omit=dev

# Copy the built dist from builder stage
COPY --from=client-builder /app/dist ./dist
COPY --from=client-builder /app/node_modules ./node_modules

# Expose port 3000
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3000 || exit 1

# Use dumb-init to handle signals
ENTRYPOINT ["dumb-init", "--"]

# Start the application
CMD ["npm", "start"]
