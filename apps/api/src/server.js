const Fastify = require('fastify')
const cors = require('@fastify/cors')
const jwt = require('@fastify/jwt')
const bcrypt = require('bcryptjs')

// Mock database
const mockUsers = []

async function buildApp() {
  const fastify = Fastify({
    logger: true
  })

  // Register CORS
  await fastify.register(cors, {
    origin: ['http://localhost:3000'],
    credentials: true,
  })

  // Register JWT
  await fastify.register(jwt, {
    secret: 'test-secret-key-for-development'
  })

  // Authentication decorator
  fastify.decorate('authenticate', async function (request, reply) {
    try {
      await request.jwtVerify()
    } catch (err) {
      reply.code(401).send({ error: 'Unauthorized' })
    }
  })

  // Auth routes
  fastify.post('/api/auth/register', async (request, reply) => {
    try {
      const { name, email, password } = request.body

      // Check if user exists
      const existingUser = mockUsers.find(u => u.email === email)
      if (existingUser) {
        return reply.code(409).send({
          success: false,
          error: 'User already exists'
        })
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 12)

      // Create user
      const user = {
        id: 'user-' + Date.now(),
        name,
        email,
        password: hashedPassword,
        createdAt: new Date()
      }

      mockUsers.push(user)

      // Generate JWT token
      const token = fastify.jwt.sign({
        userId: user.id,
        email: user.email,
      })

      return reply.send({
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            createdAt: user.createdAt
          },
          token,
        },
        message: 'Registration successful'
      })
    } catch (error) {
      return reply.code(500).send({
        success: false,
        error: 'Registration failed'
      })
    }
  })

  // Login route
  fastify.post('/api/auth/login', async (request, reply) => {
    try {
      const { email, password } = request.body

      // Find user
      const user = mockUsers.find(u => u.email === email)
      if (!user) {
        return reply.code(401).send({
          success: false,
          error: 'Invalid credentials'
        })
      }

      // Verify password
      const isValid = await bcrypt.compare(password, user.password)
      if (!isValid) {
        return reply.code(401).send({
          success: false,
          error: 'Invalid credentials'
        })
      }

      // Generate JWT token
      const token = fastify.jwt.sign({
        userId: user.id,
        email: user.email,
      })

      return reply.send({
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            createdAt: user.createdAt
          },
          token,
        },
        message: 'Login successful'
      })
    } catch (error) {
      return reply.code(500).send({
        success: false,
        error: 'Login failed'
      })
    }
  })

  // Profile route (protected)
  fastify.get('/api/auth/profile', {
    preHandler: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const userId = request.user.userId
      const user = mockUsers.find(u => u.id === userId)
      
      if (!user) {
        return reply.code(404).send({
          success: false,
          error: 'User not found'
        })
      }

      return reply.send({
        success: true,
        data: {
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            createdAt: user.createdAt
          }
        }
      })
    } catch (error) {
      return reply.code(500).send({
        success: false,
        error: 'Failed to get profile'
      })
    }
  })

  // Health check
  fastify.get('/health', async (request, reply) => {
    return { 
      status: 'ok', 
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    }
  })

  return fastify
}

// Start server
async function start() {
  try {
    const fastify = await buildApp()
    const port = 3002
    const host = 'localhost'
    
    await fastify.listen({ port, host })
    console.log(`🚀 API server running on http://${host}:${port}`)
    console.log(`📋 Health check: http://${host}:${port}/health`)
    console.log(`🔐 Register: POST http://${host}:${port}/api/auth/register`)
    console.log(`🔐 Login: POST http://${host}:${port}/api/auth/login`)
    console.log(`👤 Profile: GET http://${host}:${port}/api/auth/profile`)
  } catch (err) {
    console.error('Error starting server:', err)
    process.exit(1)
  }
}

start()