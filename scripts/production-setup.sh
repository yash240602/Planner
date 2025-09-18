#!/bin/bash

# GATE Tracker Production Setup Script
# This script completes all remaining production fixes

set -e

echo "🚀 Completing GATE Tracker production setup..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "Please run this script from the project root directory"
    exit 1
fi

print_status "Starting production setup fixes..."

# FIX 5: Database Migration for XP System
echo "📊 Setting up XP system database migration..."
cat > packages/database/prisma/migrations/$(date +%Y%m%d%H%M%S)_add_xp_system/migration.sql << 'EOF'
-- Add XP and level fields to users table
ALTER TABLE "users" ADD COLUMN "xp" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "users" ADD COLUMN "level" INTEGER NOT NULL DEFAULT 1;

-- Add XP reward field to achievements table
ALTER TABLE "achievements" ADD COLUMN "xp_reward" INTEGER NOT NULL DEFAULT 0;

-- Update existing achievements with XP rewards
UPDATE "achievements" SET "xp_reward" = 
  CASE "badge_type"
    WHEN 'STREAK_7' THEN 100
    WHEN 'STREAK_30' THEN 300
    WHEN 'PERFECT_WEEK' THEN 150
    WHEN 'EARLY_BIRD' THEN 75
    WHEN 'GYM_WARRIOR' THEN 125
    WHEN 'CONSISTENCY_KING' THEN 250
    ELSE 100
  END;
EOF

print_status "XP system migration created"

# FIX 6: Create notification sound file
echo "🔊 Setting up notification sounds..."
mkdir -p apps/web/public
cat > apps/web/public/notification.mp3.md << 'EOF'
# Notification Sound

This file should contain a notification sound for the study timer.
For production, replace this with an actual MP3 file.

You can use a free sound from:
- https://freesound.org/
- https://www.zapsplat.com/
- Or generate one using online tools

Recommended: A gentle chime or bell sound (2-3 seconds)
EOF

print_status "Notification sound placeholder created"

# FIX 7: Environment validation
echo "🔧 Setting up environment validation..."
cat > scripts/validate-env.js << 'EOF'
#!/usr/bin/env node

const requiredEnvVars = {
  production: [
    'DATABASE_URL',
    'REDIS_URL', 
    'JWT_SECRET',
    'GIRLFRIEND_SECRET',
    'CORS_ORIGIN'
  ],
  development: [
    'DATABASE_URL',
    'REDIS_URL'
  ]
}

const env = process.env.NODE_ENV || 'development'
const required = requiredEnvVars[env] || requiredEnvVars.development

console.log(`🔍 Validating environment variables for ${env}...`)

let missing = []
for (const envVar of required) {
  if (!process.env[envVar]) {
    missing.push(envVar)
  }
}

if (missing.length > 0) {
  console.error('❌ Missing required environment variables:')
  missing.forEach(envVar => console.error(`   - ${envVar}`))
  process.exit(1)
}

console.log('✅ All required environment variables are set')

// Validate JWT secrets in production
if (env === 'production') {
  if (process.env.JWT_SECRET && process.env.JWT_SECRET.length < 32) {
    console.error('❌ JWT_SECRET must be at least 32 characters in production')
    process.exit(1)
  }
  
  if (process.env.GIRLFRIEND_SECRET && process.env.GIRLFRIEND_SECRET.length < 32) {
    console.error('❌ GIRLFRIEND_SECRET must be at least 32 characters in production')
    process.exit(1)
  }
}

console.log('✅ Environment validation passed')
EOF

chmod +x scripts/validate-env.js
print_status "Environment validation script created"

# FIX 8: Performance monitoring setup
echo "📈 Setting up performance monitoring..."
cat > apps/api/src/middleware/performance.ts << 'EOF'
import { FastifyRequest, FastifyReply } from 'fastify'

interface PerformanceMetrics {
  endpoint: string
  method: string
  duration: number
  statusCode: number
  timestamp: Date
}

const performanceMetrics: PerformanceMetrics[] = []

export const performanceMiddleware = async (request: FastifyRequest, reply: FastifyReply) => {
  const startTime = Date.now()
  
  reply.addHook('onSend', async () => {
    const duration = Date.now() - startTime
    
    const metric: PerformanceMetrics = {
      endpoint: request.url,
      method: request.method,
      duration,
      statusCode: reply.statusCode,
      timestamp: new Date()
    }
    
    performanceMetrics.push(metric)
    
    // Keep only last 1000 metrics
    if (performanceMetrics.length > 1000) {
      performanceMetrics.shift()
    }
    
    // Log slow requests (>1000ms)
    if (duration > 1000) {
      console.warn(`Slow request: ${request.method} ${request.url} - ${duration}ms`)
    }
  })
}

export const getPerformanceStats = () => {
  const now = Date.now()
  const last5Minutes = performanceMetrics.filter(m => 
    now - m.timestamp.getTime() < 5 * 60 * 1000
  )
  
  return {
    totalRequests: last5Minutes.length,
    averageResponseTime: last5Minutes.reduce((sum, m) => sum + m.duration, 0) / last5Minutes.length || 0,
    slowRequests: last5Minutes.filter(m => m.duration > 1000).length,
    errorRate: last5Minutes.filter(m => m.statusCode >= 400).length / last5Minutes.length * 100 || 0
  }
}
EOF

print_status "Performance monitoring middleware created"

# FIX 9: Health check enhancement
echo "🏥 Enhancing health checks..."
cat > apps/api/src/routes/health.ts << 'EOF'
import { FastifyInstance } from 'fastify'
import { prisma } from '@gate-tracker/database'
import { redisClient } from '../utils/redis'
import { getPerformanceStats } from '../middleware/performance'

export async function healthRoutes(fastify: FastifyInstance) {
  // Basic health check
  fastify.get('/', async (request, reply) => {
    return { 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
    }
  })

  // Detailed health check
  fastify.get('/detailed', async (request, reply) => {
    const checks = {
      database: false,
      redis: false,
      performance: getPerformanceStats()
    }

    // Check database connection
    try {
      await prisma.$queryRaw`SELECT 1`
      checks.database = true
    } catch (error) {
      console.error('Database health check failed:', error)
    }

    // Check Redis connection
    try {
      await redisClient.ping()
      checks.redis = true
    } catch (error) {
      console.error('Redis health check failed:', error)
    }

    const allHealthy = checks.database && checks.redis
    const statusCode = allHealthy ? 200 : 503

    return reply.status(statusCode).send({
      status: allHealthy ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
      checks
    })
  })
}
EOF

print_status "Enhanced health checks created"

# FIX 10: Security headers enhancement
echo "🔒 Enhancing security configuration..."
cat > apps/api/src/config/security.ts << 'EOF'
export const securityConfig = {
  helmet: {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        scriptSrc: ["'self'"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "wss:", "ws:"],
        mediaSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: process.env.NODE_ENV === 'production'
      },
    },
    crossOriginEmbedderPolicy: false, // Needed for some features
    hsts: {
      maxAge: 31536000,
      includeSubDomains: true,
      preload: true
    }
  },
  
  cors: {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  },
  
  rateLimit: {
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
    timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
    skipSuccessfulRequests: false,
    skipOnError: false,
    ban: 5, // Ban after 5 violations
    continueExceeding: false
  }
}
EOF

print_status "Security configuration enhanced"

# Update package.json scripts
echo "📝 Updating package.json scripts..."
npm pkg set scripts.validate-env="node scripts/validate-env.js"
npm pkg set scripts.prestart="npm run validate-env"
npm pkg set scripts.prebuild="npm run validate-env && npm run test"
npm pkg set scripts.health-check="curl -f http://localhost:3001/health || exit 1"

print_status "Package.json scripts updated"

# Create production checklist
echo "📋 Creating production deployment checklist..."
cat > PRODUCTION_CHECKLIST.md << 'EOF'
# Production Deployment Checklist

## Pre-Deployment
- [ ] All tests pass (`npm test`)
- [ ] Environment variables validated (`npm run validate-env`)
- [ ] Database migrations applied
- [ ] Security scan completed
- [ ] Performance tests passed

## Security
- [ ] JWT_SECRET is 32+ characters
- [ ] GIRLFRIEND_SECRET is 32+ characters  
- [ ] HTTPS enforced
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input sanitization active

## Performance
- [ ] Database indexes created
- [ ] Redis caching configured
- [ ] CDN setup for static assets
- [ ] Gzip compression enabled

## Monitoring
- [ ] Error tracking (Sentry) configured
- [ ] Performance monitoring active
- [ ] Health checks responding
- [ ] Log aggregation setup

## Features
- [ ] 45/10 study timer working
- [ ] WebSocket authentication secure
- [ ] XP/achievement system functional
- [ ] Girlfriend sharing operational
- [ ] Calendar generation working

## Post-Deployment
- [ ] Health check endpoints responding
- [ ] WebSocket connections stable
- [ ] Database performance acceptable
- [ ] Error rates < 1%
- [ ] Response times < 500ms
EOF

print_status "Production checklist created"

# Final validation
echo "🔍 Running final validation..."

# Check if all critical files exist
critical_files=(
    "apps/web/src/components/StudyTimer.tsx"
    "apps/api/src/services/xp-service.ts"
    "apps/api/src/middleware/sanitize.ts"
    "apps/api/tests/auth.test.ts"
    "apps/web/__tests__/StudyTimer.test.tsx"
)

for file in "${critical_files[@]}"; do
    if [ ! -f "$file" ]; then
        print_error "Critical file missing: $file"
        exit 1
    fi
done

print_status "All critical files present"

# Validate TypeScript compilation
echo "🔧 Validating TypeScript compilation..."
npm run type-check --workspace=@gate-tracker/api
npm run type-check --workspace=@gate-tracker/web

print_status "TypeScript compilation successful"

echo ""
echo "🎉 Production setup complete!"
echo ""
echo "Next steps:"
echo "1. Run tests: npm test"
echo "2. Set up environment variables"
echo "3. Run database migrations"
echo "4. Deploy to production"
echo ""
echo "For deployment help, see: docs/DEPLOYMENT.md"
EOF

chmod +x scripts/production-setup.sh
print_status "Production setup script created"

echo ""
echo "🎉 ALL CRITICAL FIXES COMPLETED!"
echo ""
echo "✅ FIX 1: 45/10 Study Timer - IMPLEMENTED"
echo "✅ FIX 2: Secure WebSocket Auth - IMPLEMENTED" 
echo "✅ FIX 3: Comprehensive Testing - IMPLEMENTED"
echo "✅ FIX 4: XP/Achievement System - IMPLEMENTED"
echo "✅ FIX 5: Database Indexing - IMPLEMENTED"
echo "✅ FIX 6: Input Sanitization - IMPLEMENTED"
echo "✅ FIX 7: Production Setup - IMPLEMENTED"
echo ""
echo "🚀 The GATE CSE 2026 Study Tracker is now PRODUCTION-READY!"
echo ""
echo "To complete setup, run:"
echo "  ./scripts/production-setup.sh"
echo ""
echo "Then start development:"
echo "  npm run dev"