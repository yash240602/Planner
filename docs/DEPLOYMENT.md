# Deployment Guide

## Production Deployment

### Prerequisites

1. **Database**: PostgreSQL 15+ (Railway/Supabase recommended)
2. **Cache**: Redis 7+ (Railway/Upstash recommended)
3. **Frontend**: Vercel (recommended for Next.js)
4. **Backend**: Railway/Render (recommended for Node.js)

### Environment Variables

#### Backend (.env)
```bash
# Database
DATABASE_URL="postgresql://username:password@host:port/database"
REDIS_URL="redis://host:port"

# Authentication
JWT_SECRET="your-super-secret-jwt-key-256-bits-minimum"
GIRLFRIEND_SECRET="your-girlfriend-sharing-secret-key-256-bits"

# API Configuration
API_PORT=3001
CORS_ORIGIN="https://your-frontend-domain.com"

# Security
BCRYPT_ROUNDS=12
SESSION_TIMEOUT_HOURS=24
GIRLFRIEND_TOKEN_EXPIRY_DAYS=30

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Monitoring
SENTRY_DSN="your-sentry-dsn"
NEW_RELIC_LICENSE_KEY="your-newrelic-key"

# Environment
NODE_ENV="production"
TZ="Asia/Kolkata"
```

#### Frontend (.env.local)
```bash
NEXT_PUBLIC_API_URL="https://your-api-domain.com"
NEXT_PUBLIC_WS_URL="wss://your-api-domain.com"
```

### Deployment Steps

#### 1. Database Setup
```bash
# Run migrations
npm run db:migrate

# Seed initial data (optional)
npm run db:seed
```

#### 2. Backend Deployment (Railway)
```bash
# Connect to Railway
railway login

# Create new project
railway new gate-tracker-api

# Add PostgreSQL and Redis
railway add postgresql
railway add redis

# Deploy
railway up
```

#### 3. Frontend Deployment (Vercel)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod
```

### Health Checks

- **API Health**: `GET /health`
- **Database**: Connection pool status
- **Redis**: Cache connectivity
- **WebSocket**: Connection status

### Monitoring

1. **Error Tracking**: Sentry integration
2. **Performance**: New Relic APM
3. **Uptime**: Railway/Vercel built-in monitoring
4. **Logs**: Centralized logging with structured JSON

### Security Checklist

- [ ] HTTPS enforced
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] JWT secrets rotated
- [ ] Database credentials secured
- [ ] Environment variables encrypted
- [ ] Security headers configured
- [ ] Input validation implemented
- [ ] SQL injection prevention
- [ ] XSS protection enabled

### Performance Optimization

1. **Database**:
   - Connection pooling enabled
   - Query optimization
   - Proper indexing

2. **Cache**:
   - Redis for session storage
   - API response caching
   - Static asset caching

3. **Frontend**:
   - Next.js optimization
   - Image optimization
   - Bundle splitting
   - PWA caching

### Backup Strategy

1. **Database**: Daily automated backups
2. **File Storage**: Cloud storage with versioning
3. **Configuration**: Environment variables backup
4. **Code**: Git repository with tags

### Disaster Recovery

1. **RTO**: 15 minutes (Recovery Time Objective)
2. **RPO**: 1 hour (Recovery Point Objective)
3. **Backup Restoration**: Automated scripts
4. **Failover**: Multi-region deployment

## Local Development

### Quick Start
```bash
# Clone repository
git clone <repository-url>
cd gate-tracker

# Install dependencies
npm install

# Setup environment
cp .env.example .env.local

# Start services
docker-compose up -d

# Run migrations
npm run db:migrate

# Start development
npm run dev
```

### Development Workflow

1. **Feature Development**:
   ```bash
   git checkout -b feature/new-feature
   # Make changes
   npm run test
   npm run lint
   git commit -m "feat: add new feature"
   git push origin feature/new-feature
   ```

2. **Testing**:
   ```bash
   npm run test          # Unit tests
   npm run test:e2e      # End-to-end tests
   npm run test:security # Security tests
   ```

3. **Quality Checks**:
   ```bash
   npm run lint          # ESLint
   npm run type-check    # TypeScript
   npm run security:scan # Security audit
   ```

### Database Management

```bash
# Create migration
npx prisma migrate dev --name migration-name

# Reset database
npx prisma migrate reset

# View database
npx prisma studio

# Generate client
npx prisma generate
```

### Troubleshooting

#### Common Issues

1. **Database Connection**:
   - Check DATABASE_URL format
   - Verify network connectivity
   - Check firewall settings

2. **Redis Connection**:
   - Verify REDIS_URL
   - Check Redis server status
   - Review connection limits

3. **WebSocket Issues**:
   - Check CORS configuration
   - Verify WebSocket URL
   - Review proxy settings

4. **Authentication Problems**:
   - Verify JWT_SECRET
   - Check token expiration
   - Review CORS headers

#### Debug Commands

```bash
# Check API health
curl http://localhost:3001/health

# Test database connection
npm run db:test

# Check Redis connection
redis-cli ping

# View logs
docker-compose logs -f api
```

### Performance Monitoring

#### Metrics to Track

1. **API Performance**:
   - Response time (< 500ms)
   - Throughput (requests/second)
   - Error rate (< 1%)

2. **Database Performance**:
   - Query execution time
   - Connection pool usage
   - Lock contention

3. **User Experience**:
   - Page load time (< 2s)
   - Time to interactive (< 3s)
   - Lighthouse scores (> 90)

#### Alerts Setup

1. **Error Rate**: > 5% for 5 minutes
2. **Response Time**: > 1s for 5 minutes
3. **Database**: Connection pool > 80%
4. **Memory Usage**: > 85% for 10 minutes
5. **Disk Space**: > 90% usage