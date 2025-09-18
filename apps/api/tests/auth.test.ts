import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals'
import { FastifyInstance } from 'fastify'
import { build } from '../src/app'
import { prisma } from '@gate-tracker/database'

describe('Authentication Routes', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = build({ logger: false })
    await app.ready()
  })

  afterAll(async () => {
    await app.close()
    await prisma.$disconnect()
  })

  beforeEach(async () => {
    // Clean up test data
    await prisma.user.deleteMany({
      where: {
        email: {
          contains: 'test'
        }
      }
    })
  })

  describe('POST /api/auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'testpassword123',
        timezone: 'Asia/Kolkata'
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: userData
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data.user.email).toBe(userData.email)
      expect(body.data.user.name).toBe(userData.name)
      expect(body.data.token).toBeDefined()
      expect(body.data.user.password).toBeUndefined() // Password should not be returned
    })

    it('should fail with invalid email', async () => {
      const userData = {
        name: 'Test User',
        email: 'invalid-email',
        password: 'testpassword123',
        timezone: 'Asia/Kolkata'
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: userData
      })

      expect(response.statusCode).toBe(400)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(false)
      expect(body.error).toBe('Validation Error')
    })

    it('should fail with short password', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: '123',
        timezone: 'Asia/Kolkata'
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: userData
      })

      expect(response.statusCode).toBe(400)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(false)
      expect(body.error).toBe('Validation Error')
    })

    it('should fail with duplicate email', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'testpassword123',
        timezone: 'Asia/Kolkata'
      }

      // Register first user
      await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: userData
      })

      // Try to register with same email
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: userData
      })

      expect(response.statusCode).toBe(409)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(false)
      expect(body.error).toBe('User with this email already exists')
    })
  })

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create a test user
      await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          name: 'Test User',
          email: 'test@example.com',
          password: 'testpassword123',
          timezone: 'Asia/Kolkata'
        }
      })
    })

    it('should login successfully with correct credentials', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'testpassword123'
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: loginData
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data.user.email).toBe(loginData.email)
      expect(body.data.token).toBeDefined()
    })

    it('should fail with incorrect email', async () => {
      const loginData = {
        email: 'wrong@example.com',
        password: 'testpassword123'
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: loginData
      })

      expect(response.statusCode).toBe(401)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(false)
      expect(body.error).toBe('Invalid email or password')
    })

    it('should fail with incorrect password', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'wrongpassword'
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/login',
        payload: loginData
      })

      expect(response.statusCode).toBe(401)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(false)
      expect(body.error).toBe('Invalid email or password')
    })
  })

  describe('GET /api/auth/profile', () => {
    let authToken: string

    beforeEach(async () => {
      // Register and get token
      const registerResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          name: 'Test User',
          email: 'test@example.com',
          password: 'testpassword123',
          timezone: 'Asia/Kolkata'
        }
      })

      const registerBody = JSON.parse(registerResponse.body)
      authToken = registerBody.data.token
    })

    it('should return user profile with valid token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/profile',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data.user.email).toBe('test@example.com')
    })

    it('should fail without token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/profile'
      })

      expect(response.statusCode).toBe(401)
    })

    it('should fail with invalid token', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/auth/profile',
        headers: {
          authorization: 'Bearer invalid-token'
        }
      })

      expect(response.statusCode).toBe(401)
    })
  })

  describe('POST /api/auth/logout', () => {
    let authToken: string

    beforeEach(async () => {
      // Register and get token
      const registerResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          name: 'Test User',
          email: 'test@example.com',
          password: 'testpassword123',
          timezone: 'Asia/Kolkata'
        }
      })

      const registerBody = JSON.parse(registerResponse.body)
      authToken = registerBody.data.token
    })

    it('should logout successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/logout',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.message).toBe('Logout successful')
    })

    it('should fail without token', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/logout'
      })

      expect(response.statusCode).toBe(401)
    })
  })

  describe('POST /api/auth/refresh', () => {
    let authToken: string

    beforeEach(async () => {
      // Register and get token
      const registerResponse = await app.inject({
        method: 'POST',
        url: '/api/auth/register',
        payload: {
          name: 'Test User',
          email: 'test@example.com',
          password: 'testpassword123',
          timezone: 'Asia/Kolkata'
        }
      })

      const registerBody = JSON.parse(registerResponse.body)
      authToken = registerBody.data.token
    })

    it('should refresh token successfully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/refresh',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data.token).toBeDefined()
      expect(body.data.token).not.toBe(authToken) // Should be a new token
    })

    it('should fail without token', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/auth/refresh'
      })

      expect(response.statusCode).toBe(401)
    })
  })
})