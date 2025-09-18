import { FastifyInstance } from 'fastify'
import { prisma } from '@gate-tracker/database'
import { StudySessionSchema, getISTDate, formatISTDate } from '@gate-tracker/shared'
import { NotFoundError, ValidationError } from '../utils/error-handler'
import { cacheService, cacheKeys } from '../utils/redis'
import { achievementService } from '../services/achievement-service'
import { websocketService } from '../websocket/service'

export async function studyRoutes(fastify: FastifyInstance) {
  // Create or update study session
  fastify.post('/session', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const body = StudySessionSchema.parse({
      ...request.body,
      userId,
    })
    
    const sessionDate = new Date(body.date)
    const dateStr = formatISTDate(sessionDate)
    
    // Validate daily block limit (max 8 blocks per day)
    if (body.studyBlocks > 8) {
      return reply.status(400).send({
        success: false,
        error: 'Daily limit exceeded',
        message: 'Maximum 8 study blocks allowed per day'
      })
    }
    
    // Upsert study session
    const studySession = await prisma.studySession.upsert({
      where: {
        userId_date: {
          userId,
          date: sessionDate,
        }
      },
      update: {
        gateTopic: body.gateTopic,
        dsaProblems: body.dsaProblems,
        mlConcept: body.mlConcept,
        javaTask: body.javaTask,
        gymTiming: body.gymTiming,
        energyBefore: body.energyBefore,
        energyAfter: body.energyAfter,
        dailyWin: body.dailyWin,
        studyBlocks: body.studyBlocks,
        totalMinutes: body.totalMinutes,
      },
      create: {
        userId,
        date: sessionDate,
        gateTopic: body.gateTopic,
        dsaProblems: body.dsaProblems,
        mlConcept: body.mlConcept,
        javaTask: body.javaTask,
        gymTiming: body.gymTiming,
        energyBefore: body.energyBefore,
        energyAfter: body.energyAfter,
        dailyWin: body.dailyWin,
        studyBlocks: body.studyBlocks,
        totalMinutes: body.totalMinutes,
      }
    })
    
    // Clear cache
    await cacheService.del(cacheKeys.studySession(userId, dateStr))
    
    // Award XP for study blocks (async to not block response)
    const { xpService } = await import('../services/xp-service')
    xpService.awardStudyBlockXP(userId, body.studyBlocks).catch(console.error)
    
    // Check for achievements (async to not block response)
    achievementService.checkAndAwardAchievements(userId).catch(console.error)
    
    // Notify girlfriend via WebSocket (async to not block response)
    websocketService.notifyGirlfriend(userId, {
      type: 'STUDY_SESSION_UPDATED',
      data: studySession,
      timestamp: new Date(),
    }).catch(console.error)
    
    return reply.send({
      success: true,
      data: studySession,
      message: 'Study session saved successfully'
    })
  })
  
  // Get study session by date
  fastify.get('/session/:date', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { date } = request.params
    
    // Try cache first
    const cached = await cacheService.get(cacheKeys.studySession(userId, date))
    if (cached) {
      return reply.send({
        success: true,
        data: cached
      })
    }
    
    const studySession = await prisma.studySession.findUnique({
      where: {
        userId_date: {
          userId,
          date: new Date(date),
        }
      }
    })
    
    if (!studySession) {
      throw new NotFoundError('Study session not found for this date')
    }
    
    // Cache for 1 hour
    await cacheService.set(cacheKeys.studySession(userId, date), studySession, 3600)
    
    return reply.send({
      success: true,
      data: studySession
    })
  })
  
  // Get study sessions for date range
  fastify.get('/sessions', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { startDate, endDate, limit = 30, offset = 0 } = request.query
    
    const whereClause: any = { userId }
    
    if (startDate && endDate) {
      whereClause.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      }
    }
    
    const [sessions, total] = await Promise.all([
      prisma.studySession.findMany({
        where: whereClause,
        orderBy: { date: 'desc' },
        take: parseInt(limit),
        skip: parseInt(offset),
      }),
      prisma.studySession.count({ where: whereClause })
    ])
    
    return reply.send({
      success: true,
      data: sessions,
      pagination: {
        total,
        limit: parseInt(limit),
        offset: parseInt(offset),
        hasMore: total > parseInt(offset) + parseInt(limit),
      }
    })
  })
  
  // Get study statistics
  fastify.get('/stats', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { period = '30' } = request.query // days
    
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - parseInt(period))
    
    const sessions = await prisma.studySession.findMany({
      where: {
        userId,
        date: {
          gte: startDate,
        }
      },
      orderBy: { date: 'desc' }
    })
    
    // Calculate statistics
    const totalSessions = sessions.length
    const totalStudyBlocks = sessions.reduce((sum, s) => sum + s.studyBlocks, 0)
    const totalMinutes = sessions.reduce((sum, s) => sum + s.totalMinutes, 0)
    const totalDsaProblems = sessions.reduce((sum, s) => sum + s.dsaProblems, 0)
    
    // Calculate streak
    let currentStreak = 0
    const today = formatISTDate(getISTDate())
    const sortedSessions = sessions.sort((a, b) => b.date.getTime() - a.date.getTime())
    
    for (let i = 0; i < sortedSessions.length; i++) {
      const sessionDate = formatISTDate(sortedSessions[i].date)
      const expectedDate = new Date()
      expectedDate.setDate(expectedDate.getDate() - i)
      const expectedDateStr = formatISTDate(expectedDate)
      
      if (sessionDate === expectedDateStr) {
        currentStreak++
      } else {
        break
      }
    }
    
    // Energy correlation analysis
    const morningGymSessions = sessions.filter(s => s.gymTiming === 'MORNING' && s.energyAfter)
    const eveningGymSessions = sessions.filter(s => s.gymTiming === 'EVENING' && s.energyAfter)
    const noGymSessions = sessions.filter(s => s.gymTiming === 'NONE' && s.energyAfter)
    
    const avgEnergyMorningGym = morningGymSessions.length > 0
      ? morningGymSessions.reduce((sum, s) => sum + (s.energyAfter || 0), 0) / morningGymSessions.length
      : 0
      
    const avgEnergyEveningGym = eveningGymSessions.length > 0
      ? eveningGymSessions.reduce((sum, s) => sum + (s.energyAfter || 0), 0) / eveningGymSessions.length
      : 0
      
    const avgEnergyNoGym = noGymSessions.length > 0
      ? noGymSessions.reduce((sum, s) => sum + (s.energyAfter || 0), 0) / noGymSessions.length
      : 0
    
    let gymRecommendation = 'Continue tracking to get personalized recommendations'
    if (avgEnergyMorningGym > avgEnergyEveningGym && avgEnergyMorningGym > avgEnergyNoGym) {
      gymRecommendation = 'Morning gym sessions boost your energy the most! 🌅'
    } else if (avgEnergyEveningGym > avgEnergyMorningGym && avgEnergyEveningGym > avgEnergyNoGym) {
      gymRecommendation = 'Evening gym sessions work best for your energy levels 🌆'
    }
    
    const stats = {
      period: parseInt(period),
      totalSessions,
      totalStudyBlocks,
      totalMinutes,
      totalDsaProblems,
      currentStreak,
      averageSessionLength: totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0,
      averageBlocksPerDay: totalSessions > 0 ? Math.round(totalStudyBlocks / totalSessions) : 0,
      energyAnalysis: {
        morningGym: Math.round(avgEnergyMorningGym * 10) / 10,
        eveningGym: Math.round(avgEnergyEveningGym * 10) / 10,
        noGym: Math.round(avgEnergyNoGym * 10) / 10,
        recommendation: gymRecommendation,
      },
      recentSessions: sessions.slice(0, 7), // Last 7 sessions
    }
    
    return reply.send({
      success: true,
      data: stats
    })
  })
  
  // Delete study session
  fastify.delete('/session/:date', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { date } = request.params
    
    const deletedSession = await prisma.studySession.delete({
      where: {
        userId_date: {
          userId,
          date: new Date(date),
        }
      }
    })
    
    // Clear cache
    await cacheService.del(cacheKeys.studySession(userId, date))
    
    return reply.send({
      success: true,
      data: deletedSession,
      message: 'Study session deleted successfully'
    })
  })
}