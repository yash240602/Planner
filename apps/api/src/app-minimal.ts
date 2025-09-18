import Fastify, { FastifyInstance } from 'fastify'
import cors from '@fastify/cors'
import jwt from '@fastify/jwt'
import { authRoutes } from './routes/auth-working'

export interface AppOptions {
  logger?: boolean
}

export function build(opts: AppOptions = {}): FastifyInstance {
  const fastify = Fastify({
    logger: opts.logger ?? true,
  })

  // CORS configuration
  fastify.register(cors, {
    origin: ['http://localhost:3000'],
    credentials: true,
  })

  // JWT authentication
  fastify.register(jwt, {
    secret: 'test-secret-key-for-development',
    sign: {
      expiresIn: '24h',
    },
  })

  // Authentication decorator
  fastify.decorate('authenticate', async function (request: any, reply: any) {
    try {
      await request.jwtVerify()
    } catch (err) {
      reply.code(401).send({ error: 'Unauthorized' })
    }
  })

  // Routes
  fastify.register(authRoutes, { prefix: '/api/auth' })

  // Health check
  fastify.get('/health', async (request, reply) => {
    return { 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    }
  })

  // Basic error handler
  fastify.setErrorHandler((error, request, reply) => {
    request.log.error(error)
    reply.status(500).send({ error: 'Internal Server Error' })
  })

  return fastify
}