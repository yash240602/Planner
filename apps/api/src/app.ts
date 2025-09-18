import Fastify, { FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import jwt from '@fastify/jwt'
import websocket from '@fastify/websocket'
import multipart from '@fastify/multipart'

import { authRoutes } from './routes/auth'
import { studyRoutes } from './routes/study'
import { spacedRepetitionRoutes } from './routes/spaced-repetition'
import { girlfriendRoutes } from './routes/girlfriend'
import { achievementRoutes } from './routes/achievements'
import { calendarRoutes } from './routes/calendar'
import { websocketHandler } from './websocket/handler'
import { errorHandler } from './utils/error-handler'
import { redisClient } from './utils/redis'
import { sanitizationMiddleware } from './middleware/sanitize'
import { sanitizeInput } from './middleware/sanitize'
import { pdfQueue, createPDFWorker } from './queues/pdf-queue'
import { ScalableWebSocketService } from './websocket/scalable-service'

export interface AppOptions {
  logger?: boolean
}

export function build(opts: AppOptions = {}): FastifyInstance {
  const fastify = Fastify({
    logger: opts.logger ?? (process.env.NODE_ENV === 'production' ? { level: 'warn' } : { level: 'info' }),
  })

  // Initialize PDF worker if in worker mode
  if (process.env.NODE_ROLE === 'worker') {
    createPDFWorker();
    console.log('📄 PDF Worker mode initialized');
  } else {
    console.log('🚀 API Server mode initialized');
  }

  // Security middleware
  fastify.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
  })

  // CORS configuration
  fastify.register(cors, {
    origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3000'],
    credentials: true,
  })

  // Rate limiting (skip in test environment)
  if (process.env.NODE_ENV !== 'test') {
    fastify.register(rateLimit, {
      max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'),
      timeWindow: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
      redis: redisClient,
    })
  }

  // JWT authentication
  fastify.register(jwt, {
    secret: process.env.JWT_SECRET || 'test-secret-key-for-development',
    sign: {
      expiresIn: '24h',
    },
  })

  // File upload support
  fastify.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
    },
  })

  // WebSocket support (skip in test environment)
  if (process.env.NODE_ENV !== 'test') {
    fastify.register(websocket)
    
    // Initialize scalable WebSocket service after websocket registration
    fastify.addHook('onReady', async () => {
      const wsService = new ScalableWebSocketService(fastify.websocketServer);
      fastify.decorate('wsService', wsService);
    });
  }

  // Input sanitization middleware
  fastify.addHook('preHandler', async (request: any, reply: any) => {
    // Skip sanitization for certain routes
    const skipRoutes = ['/health', '/api/calendar/generate']
    if (skipRoutes.some(route => request.url.includes(route))) {
      return
    }

    // Sanitize request body string fields
    if (request.body && typeof request.body === 'object') {
      const userContentFields = ['dailyWin', 'gateTopic', 'mlConcept', 'javaTask', 'topic', 'message', 'name', 'girlfriendName']
      
      for (const field of userContentFields) {
        if (request.body[field] && typeof request.body[field] === 'string') {
          request.body[field] = sanitizeInput(request.body[field])
        }
      }
    }
  })

  // Authentication decorator
  fastify.decorate('authenticate', async function (request: any, reply: any) {
    try {
      await request.jwtVerify()
    } catch (err) {
      reply.send(err)
    }
  })

  // Input sanitization middleware
  fastify.addHook('preHandler', sanitizationMiddleware)

  // Routes
  fastify.register(authRoutes, { prefix: '/api/auth' })
  fastify.register(studyRoutes, { prefix: '/api/study' })
  fastify.register(spacedRepetitionRoutes, { prefix: '/api/spaced-repetition' })
  fastify.register(girlfriendRoutes, { prefix: '/api/girlfriend' })
  fastify.register(achievementRoutes, { prefix: '/api/achievements' })
  fastify.register(calendarRoutes, { prefix: '/api/calendar' })

  // WebSocket handler (skip in test environment)
  if (process.env.NODE_ENV !== 'test') {
    fastify.register(websocketHandler, { prefix: '/ws' })
  }

  // Health check
  fastify.get('/health', async (request, reply) => {
    return { 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV,
    }
  })

  // Error handling
  fastify.setErrorHandler(errorHandler)

  return fastify
}