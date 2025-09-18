import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals'
import { FastifyInstance } from 'fastify'
import { build } from '../src/app'
import { prisma } from '@gate-tracker/database'

describe('Study Session Routes', () => {
  let app: FastifyInstance
  let authToken: string
  let userId: string

  beforeAll(async () => {
    app = build({ logger: false })
    await app.ready()

    // Create test user and get auth token
    const registerResponse = await app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: {
        name: 'Test User',
        email: 'study-test@example.com',
        password: 'testpassword123',
        timezone: 'Asia/Kolkata'
      }
    })

    const registerBody = JSON.parse(registerResponse.body)
    authToken = registerBody.data.token
    userId = registerBody.data.user.id
  })

  afterAll(async () => {
    await app.close()
    await prisma.$disconnect()
  })

  beforeEach(async () => {
    // Clean up test study sessions
    await prisma.studySession.deleteMany({
      where: { userId }
    })
  })

  describe('POST /api/study/session', () => {
    it('should create a new study session', async () => {
      const sessionData = {
        date: '2025-01-15',
        gateTopic: 'Operating Systems',
        dsaProblems: 5,
        mlConcept: 'Linear Regression',
        javaTask: 'Spring Boot API',
        gymTiming: 'MORNING',
        energyBefore: 7,
        energyAfter: 9,
        dailyWin: 'Completed OS chapter',
        studyBlocks: 6,
        totalMinutes: 270
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/study/session',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: sessionData
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data.gateTopic).toBe(sessionData.gateTopic)
      expect(body.data.dsaProblems).toBe(sessionData.dsaProblems)
      expect(body.data.studyBlocks).toBe(sessionData.studyBlocks)
    })

    it('should update existing study session for same date', async () => {
      const sessionData = {
        date: '2025-01-15',
        gateTopic: 'Operating Systems',
        dsaProblems: 5,
        studyBlocks: 6,
        totalMinutes: 270
      }

      // Create initial session
      await app.inject({
        method: 'POST',
        url: '/api/study/session',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: sessionData
      })

      // Update session
      const updatedData = {
        ...sessionData,
        dsaProblems: 10,
        studyBlocks: 8
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/study/session',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: updatedData
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data.dsaProblems).toBe(10)
      expect(body.data.studyBlocks).toBe(8)
    })

    it('should fail without authentication', async () => {
      const sessionData = {
        date: '2025-01-15',
        studyBlocks: 6,
        totalMinutes: 270
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/study/session',
        payload: sessionData
      })

      expect(response.statusCode).toBe(401)
    })

    it('should validate required fields', async () => {
      const invalidData = {
        // Missing required fields
        gateTopic: 'Operating Systems'
      }

      const response = await app.inject({
        method: 'POST',
        url: '/api/study/session',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: invalidData
      })

      expect(response.statusCode).toBe(400)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(false)
      expect(body.error).toBe('Validation Error')
    })
  })

  describe('GET /api/study/session/:date', () => {
    beforeEach(async () => {
      // Create a test session
      await app.inject({
        method: 'POST',
        url: '/api/study/session',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          date: '2025-01-15',
          gateTopic: 'Operating Systems',
          dsaProblems: 5,
          studyBlocks: 6,
          totalMinutes: 270
        }
      })
    })

    it('should retrieve study session by date', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/study/session/2025-01-15',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data.gateTopic).toBe('Operating Systems')
      expect(body.data.dsaProblems).toBe(5)
    })

    it('should return 404 for non-existent session', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/study/session/2025-01-20',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(404)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(false)
      expect(body.error).toBe('Study session not found for this date')
    })

    it('should fail without authentication', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/study/session/2025-01-15'
      })

      expect(response.statusCode).toBe(401)
    })
  })

  describe('GET /api/study/sessions', () => {
    beforeEach(async () => {
      // Create multiple test sessions
      const sessions = [
        {
          date: '2025-01-15',
          gateTopic: 'Operating Systems',
          studyBlocks: 6,
          totalMinutes: 270
        },
        {
          date: '2025-01-16',
          gateTopic: 'Database Systems',
          studyBlocks: 4,
          totalMinutes: 180
        },
        {
          date: '2025-01-17',
          gateTopic: 'Computer Networks',
          studyBlocks: 8,
          totalMinutes: 360
        }
      ]

      for (const session of sessions) {
        await app.inject({
          method: 'POST',
          url: '/api/study/session',
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: session
        })
      }
    })

    it('should retrieve all study sessions', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/study/sessions',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data).toHaveLength(3)
      expect(body.pagination.total).toBe(3)
    })

    it('should support date range filtering', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/study/sessions?startDate=2025-01-16&endDate=2025-01-17',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data).toHaveLength(2)
    })

    it('should support pagination', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/study/sessions?limit=2&offset=1',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data).toHaveLength(2)
      expect(body.pagination.limit).toBe(2)
      expect(body.pagination.offset).toBe(1)
    })
  })

  describe('GET /api/study/stats', () => {
    beforeEach(async () => {
      // Create test sessions with different gym timings and energy levels
      const sessions = [
        {
          date: '2025-01-15',
          studyBlocks: 6,
          totalMinutes: 270,
          dsaProblems: 5,
          gymTiming: 'MORNING',
          energyBefore: 7,
          energyAfter: 9
        },
        {
          date: '2025-01-16',
          studyBlocks: 4,
          totalMinutes: 180,
          dsaProblems: 3,
          gymTiming: 'EVENING',
          energyBefore: 6,
          energyAfter: 8
        },
        {
          date: '2025-01-17',
          studyBlocks: 8,
          totalMinutes: 360,
          dsaProblems: 7,
          gymTiming: 'NONE',
          energyBefore: 5,
          energyAfter: 6
        }
      ]

      for (const session of sessions) {
        await app.inject({
          method: 'POST',
          url: '/api/study/session',
          headers: {
            authorization: `Bearer ${authToken}`
          },
          payload: session
        })
      }
    })

    it('should calculate study statistics', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/study/stats',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      
      const stats = body.data
      expect(stats.totalSessions).toBe(3)
      expect(stats.totalStudyBlocks).toBe(18) // 6 + 4 + 8
      expect(stats.totalMinutes).toBe(810) // 270 + 180 + 360
      expect(stats.totalDsaProblems).toBe(15) // 5 + 3 + 7
      expect(stats.energyAnalysis).toBeDefined()
      expect(stats.energyAnalysis.morningGym).toBe(9)
      expect(stats.energyAnalysis.eveningGym).toBe(8)
      expect(stats.energyAnalysis.noGym).toBe(6)
    })

    it('should support custom period', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/study/stats?period=7',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.data.period).toBe(7)
    })
  })

  describe('DELETE /api/study/session/:date', () => {
    beforeEach(async () => {
      // Create a test session
      await app.inject({
        method: 'POST',
        url: '/api/study/session',
        headers: {
          authorization: `Bearer ${authToken}`
        },
        payload: {
          date: '2025-01-15',
          gateTopic: 'Operating Systems',
          studyBlocks: 6,
          totalMinutes: 270
        }
      })
    })

    it('should delete study session', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/study/session/2025-01-15',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(200)
      
      const body = JSON.parse(response.body)
      expect(body.success).toBe(true)
      expect(body.message).toBe('Study session deleted successfully')
    })

    it('should fail to delete non-existent session', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/study/session/2025-01-20',
        headers: {
          authorization: `Bearer ${authToken}`
        }
      })

      expect(response.statusCode).toBe(404)
    })

    it('should fail without authentication', async () => {
      const response = await app.inject({
        method: 'DELETE',
        url: '/api/study/session/2025-01-15'
      })

      expect(response.statusCode).toBe(401)
    })
  })
})