import { FastifyInstance } from 'fastify'
import { v4 as uuidv4 } from 'uuid'
import { prisma } from '@gate-tracker/database'
import { GirlfriendShareSchema } from '@gate-tracker/shared'
import { NotFoundError, AuthorizationError } from '../utils/error-handler'
import { cacheService, cacheKeys } from '../utils/redis'

export async function girlfriendRoutes(fastify: FastifyInstance) {
  // Create girlfriend sharing token
  fastify.post('/share', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const body = GirlfriendShareSchema.parse(request.body)
    
    // Check if user already has an active share
    const existingShare = await prisma.sharedProgress.findFirst({
      where: {
        userId,
        isActive: true,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        }
      }
    })
    
    if (existingShare) {
      // Update existing share
      const updatedShare = await prisma.sharedProgress.update({
        where: { id: existingShare.id },
        data: {
          girlfriendName: body.girlfriendName,
          permissions: body.permissions,
          expiresAt: new Date(Date.now() + body.expiryDays * 24 * 60 * 60 * 1000),
        }
      })
      
      // Update cache
      await cacheService.set(
        cacheKeys.girlfriendToken(updatedShare.girlfriendToken),
        { userId, permissions: body.permissions },
        body.expiryDays * 24 * 60 * 60
      )
      
      return reply.send({
        success: true,
        data: {
          token: updatedShare.girlfriendToken,
          girlfriendName: updatedShare.girlfriendName,
          permissions: updatedShare.permissions,
          expiresAt: updatedShare.expiresAt,
        },
        message: 'Girlfriend sharing updated successfully'
      })
    }
    
    // Create new sharing token
    const girlfriendToken = uuidv4()
    const expiresAt = new Date(Date.now() + body.expiryDays * 24 * 60 * 60 * 1000)
    
    const sharedProgress = await prisma.sharedProgress.create({
      data: {
        userId,
        girlfriendToken,
        girlfriendName: body.girlfriendName,
        permissions: body.permissions,
        expiresAt,
      }
    })
    
    // Cache the token for quick validation
    await cacheService.set(
      cacheKeys.girlfriendToken(girlfriendToken),
      { userId, permissions: body.permissions },
      body.expiryDays * 24 * 60 * 60
    )
    
    return reply.send({
      success: true,
      data: {
        token: girlfriendToken,
        girlfriendName: body.girlfriendName,
        permissions: body.permissions,
        expiresAt,
      },
      message: 'Girlfriend sharing created successfully'
    })
  })
  
  // Get shared progress (girlfriend view)
  fastify.get('/progress/:token', async (request: any, reply) => {
    const { token } = request.params
    
    // Check cache first
    const cachedToken = await cacheService.get(cacheKeys.girlfriendToken(token))
    
    let sharedProgress
    if (cachedToken) {
      sharedProgress = await prisma.sharedProgress.findUnique({
        where: { girlfriendToken: token },
        include: { user: { select: { name: true } } }
      })
    } else {
      sharedProgress = await prisma.sharedProgress.findUnique({
        where: { 
          girlfriendToken: token,
          isActive: true,
          revokedAt: null,
          expiresAt: { gt: new Date() }
        },
        include: { user: { select: { name: true } } }
      })
    }
    
    if (!sharedProgress) {
      throw new NotFoundError('Invalid or expired sharing token')
    }
    
    const userId = sharedProgress.userId
    const permissions = sharedProgress.permissions as any
    
    // Get study sessions for the last 30 days
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const studySessions = await prisma.studySession.findMany({
      where: {
        userId,
        date: { gte: thirtyDaysAgo }
      },
      orderBy: { date: 'desc' },
      select: {
        date: true,
        studyBlocks: true,
        totalMinutes: true,
        dailyWin: true,
        gymTiming: true,
        dsaProblems: true,
        gateTopic: permissions.viewProgress,
        mlConcept: permissions.viewProgress,
        javaTask: permissions.viewProgress,
      }
    })
    
    // Get achievements if permitted
    let achievements = []
    if (permissions.viewAchievements) {
      achievements = await prisma.achievement.findMany({
        where: { userId },
        orderBy: { earnedAt: 'desc' },
        take: 10,
      })
    }
    
    // Calculate statistics
    const totalSessions = studySessions.length
    const totalStudyBlocks = studySessions.reduce((sum, s) => sum + s.studyBlocks, 0)
    const totalMinutes = studySessions.reduce((sum, s) => sum + s.totalMinutes, 0)
    
    // Calculate current streak
    let currentStreak = 0
    const sortedSessions = studySessions.sort((a, b) => b.date.getTime() - a.date.getTime())
    
    for (let i = 0; i < sortedSessions.length; i++) {
      const sessionDate = new Date(sortedSessions[i].date)
      const expectedDate = new Date()
      expectedDate.setDate(expectedDate.getDate() - i)
      
      if (sessionDate.toDateString() === expectedDate.toDateString()) {
        currentStreak++
      } else {
        break
      }
    }
    
    const progressData = {
      studentName: sharedProgress.user.name,
      girlfriendName: sharedProgress.girlfriendName,
      permissions,
      stats: {
        totalSessions,
        totalStudyBlocks,
        totalMinutes,
        currentStreak,
        averageSessionLength: totalSessions > 0 ? Math.round(totalMinutes / totalSessions) : 0,
      },
      recentSessions: studySessions.slice(0, 7),
      achievements: permissions.viewAchievements ? achievements : [],
      lastUpdated: new Date(),
    }
    
    return reply.send({
      success: true,
      data: progressData
    })
  })
  
  // Add girlfriend comment/reaction
  fastify.post('/comment/:token', async (request: any, reply) => {
    const { token } = request.params
    const { message, type = 'comment' } = request.body
    
    if (!message || message.trim().length === 0) {
      throw new ValidationError('Comment message is required')
    }
    
    // Validate token and permissions
    const sharedProgress = await prisma.sharedProgress.findUnique({
      where: { 
        girlfriendToken: token,
        isActive: true,
        revokedAt: null,
        expiresAt: { gt: new Date() }
      }
    })
    
    if (!sharedProgress) {
      throw new NotFoundError('Invalid or expired sharing token')
    }
    
    const permissions = sharedProgress.permissions as any
    if (!permissions.addComments) {
      throw new AuthorizationError('Comment permission not granted')
    }
    
    // Store comment in Redis for real-time delivery
    const commentData = {
      id: uuidv4(),
      girlfriendName: sharedProgress.girlfriendName,
      message: message.trim(),
      type,
      timestamp: new Date(),
    }
    
    const commentsKey = `comments:${sharedProgress.userId}`
    await cacheService.set(commentsKey, commentData, 7 * 24 * 60 * 60) // 7 days
    
    // Notify student via WebSocket
    // This would be handled by the WebSocket service
    
    return reply.send({
      success: true,
      data: commentData,
      message: 'Comment added successfully'
    })
  })
  
  // Revoke girlfriend sharing
  fastify.delete('/share', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    
    const updatedShare = await prisma.sharedProgress.updateMany({
      where: {
        userId,
        isActive: true,
        revokedAt: null,
      },
      data: {
        isActive: false,
        revokedAt: new Date(),
      }
    })
    
    // Clear cache
    const activeShares = await prisma.sharedProgress.findMany({
      where: { userId },
      select: { girlfriendToken: true }
    })
    
    for (const share of activeShares) {
      await cacheService.del(cacheKeys.girlfriendToken(share.girlfriendToken))
    }
    
    return reply.send({
      success: true,
      message: 'Girlfriend sharing revoked successfully'
    })
  })
  
  // Get current sharing status
  fastify.get('/share/status', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    
    const activeShare = await prisma.sharedProgress.findFirst({
      where: {
        userId,
        isActive: true,
        revokedAt: null,
        expiresAt: { gt: new Date() }
      }
    })
    
    return reply.send({
      success: true,
      data: {
        isActive: !!activeShare,
        share: activeShare ? {
          girlfriendName: activeShare.girlfriendName,
          permissions: activeShare.permissions,
          createdAt: activeShare.createdAt,
          expiresAt: activeShare.expiresAt,
          token: activeShare.girlfriendToken,
        } : null
      }
    })
  })
}