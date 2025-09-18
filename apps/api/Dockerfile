FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY turbo.json ./
COPY apps/api/package*.json ./apps/api/

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY apps/api ./apps/api
COPY packages ./packages

# Build the application
RUN npm run build

# Create non-root user
RUN addgroup -g 1001 -S nodejs
RUN adduser -S nextjs -u 1001

# Create directories for uploads
RUN mkdir -p /app/public/pdfs && chown -R nextjs:nodejs /app/public

USER nextjs

EXPOSE 3001

# Support both API and Worker modes
CMD ["sh", "-c", "if [ \"$NODE_ROLE\" = \"worker\" ]; then npm run start:worker; else npm run start:api; fi"]