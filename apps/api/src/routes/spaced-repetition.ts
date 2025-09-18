import { FastifyInstance } from 'fastify'
import { prisma } from '@gate-tracker/database'
import { SpacedReviewSchema, calculateNextReview, getISTDate } from '@gate-tracker/shared'
import { NotFoundError } from '../utils/error-handler'
import { cacheService, cacheKeys } from '../utils/redis'

export async function spacedRepetitionRoutes(fastify: FastifyInstance) {
  // Add new topic for spaced repetition
  fastify.post('/topic', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const body = SpacedReviewSchema.parse({
      ...request.body,
      userId,
    })
    
    // Check if topic already exists
    const existingTopic = await prisma.spacedReview.findFirst({
      where: {
        userId,
        topic: body.topic,
        subjectType: body.subjectType,
      }
    })
    
    if (existingTopic) {
      return reply.status(409).send({
        success: false,
        error: 'Topic already exists',
        message: 'This topic is already in your spaced repetition system'
      })
    }
    
    const spacedReview = await prisma.spacedReview.create({
      data: {
        userId,
        topic: body.topic,
        subjectType: body.subjectType,
        firstLearned: new Date(body.firstLearned),
        nextReview: new Date(body.nextReview),
        intervalDays: body.intervalDays,
        accuracyScore: body.accuracyScore,
        masteryLevel: body.masteryLevel,
      }
    })
    
    // Clear cache
    await cacheService.del(cacheKeys.spacedReviews(userId))
    
    return reply.send({
      success: true,
      data: spacedReview,
      message: 'Topic added to spaced repetition successfully'
    })
  })
  
  // Get due reviews
  fastify.get('/due', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const today = getISTDate()
    
    const dueReviews = await prisma.spacedReview.findMany({
      where: {
        userId,
        nextReview: {
          lte: today,
        },
        masteryLevel: {
          not: 'MASTERED',
        }
      },
      orderBy: [
        { nextReview: 'asc' },
        { intervalDays: 'asc' },
      ]
    })
    
    // Categorize by urgency
    const overdue = dueReviews.filter(r => r.nextReview < today)
    const dueToday = dueReviews.filter(r => 
      r.nextReview.toDateString() === today.toDateString()
    )
    
    return reply.send({
      success: true,
      data: {
        all: dueReviews,
        overdue,
        dueToday,
        counts: {
          total: dueReviews.length,
          overdue: overdue.length,
          dueToday: dueToday.length,
        }
      }
    })
  })
  
  // Submit review result
  fastify.post('/review/:id', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { id } = request.params
    const { accuracy } = request.body
    
    if (!accuracy || accuracy < 0 || accuracy > 100) {
      return reply.status(400).send({
        success: false,
        error: 'Invalid accuracy score',
        message: 'Accuracy must be between 0 and 100'
      })
    }
    
    const spacedReview = await prisma.spacedReview.findFirst({
      where: { id, userId }
    })
    
    if (!spacedReview) {
      throw new NotFoundError('Spaced review not found')
    }
    
    // Calculate next review date and interval
    const { nextInterval, nextReviewDate } = calculateNextReview(
      spacedReview.intervalDays,
      accuracy,
      spacedReview.reviewCount
    )
    
    // Determine mastery level
    let masteryLevel = spacedReview.masteryLevel
    if (accuracy >= 90 && spacedReview.reviewCount >= 4) {
      masteryLevel = 'MASTERED'
    } else if (accuracy >= 70) {
      masteryLevel = 'REVIEWING'
    } else {
      masteryLevel = 'LEARNING'
    }
    
    // Update the review
    const updatedReview = await prisma.spacedReview.update({
      where: { id },
      data: {
        nextReview: nextReviewDate,
        intervalDays: nextInterval,
        accuracyScore: accuracy,
        masteryLevel,
        reviewCount: spacedReview.reviewCount + 1,
      }
    })
    
    // Clear cache
    await cacheService.del(cacheKeys.spacedReviews(userId))
    
    return reply.send({
      success: true,
      data: {
        review: updatedReview,
        nextInterval,
        nextReviewDate,
        masteryLevel,
      },
      message: `Review submitted! Next review in ${nextInterval} day(s)`
    })
  })
  
  // Get all topics by subject
  fastify.get('/topics', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { subjectType, masteryLevel } = request.query
    
    // Try cache first
    const cacheKey = `${cacheKeys.spacedReviews(userId)}:${subjectType || 'all'}:${masteryLevel || 'all'}`
    const cached = await cacheService.get(cacheKey)
    if (cached) {
      return reply.send({
        success: true,
        data: cached
      })
    }
    
    const whereClause: any = { userId }
    if (subjectType) {
      whereClause.subjectType = subjectType
    }
    if (masteryLevel) {
      whereClause.masteryLevel = masteryLevel
    }
    
    const topics = await prisma.spacedReview.findMany({
      where: whereClause,
      orderBy: [
        { masteryLevel: 'asc' },
        { nextReview: 'asc' },
      ]
    })
    
    // Group by subject type
    const groupedTopics = topics.reduce((acc, topic) => {
      if (!acc[topic.subjectType]) {
        acc[topic.subjectType] = []
      }
      acc[topic.subjectType].push(topic)
      return acc
    }, {} as Record<string, typeof topics>)
    
    const result = {
      topics,
      groupedBySubject: groupedTopics,
      stats: {
        total: topics.length,
        learning: topics.filter(t => t.masteryLevel === 'LEARNING').length,
        reviewing: topics.filter(t => t.masteryLevel === 'REVIEWING').length,
        mastered: topics.filter(t => t.masteryLevel === 'MASTERED').length,
      }
    }
    
    // Cache for 30 minutes
    await cacheService.set(cacheKey, result, 1800)
    
    return reply.send({
      success: true,
      data: result
    })
  })
  
  // Update topic
  fastify.put('/topic/:id', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { id } = request.params
    const { topic, subjectType } = request.body
    
    const updatedTopic = await prisma.spacedReview.updateMany({
      where: { id, userId },
      data: {
        topic,
        subjectType,
      }
    })
    
    if (updatedTopic.count === 0) {
      throw new NotFoundError('Topic not found')
    }
    
    // Clear cache
    await cacheService.del(cacheKeys.spacedReviews(userId))
    
    return reply.send({
      success: true,
      message: 'Topic updated successfully'
    })
  })
  
  // Delete topic
  fastify.delete('/topic/:id', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { id } = request.params
    
    const deletedTopic = await prisma.spacedReview.deleteMany({
      where: { id, userId }
    })
    
    if (deletedTopic.count === 0) {
      throw new NotFoundError('Topic not found')
    }
    
    // Clear cache
    await cacheService.del(cacheKeys.spacedReviews(userId))
    
    return reply.send({
      success: true,
      message: 'Topic deleted successfully'
    })
  })
  
  // Get spaced repetition statistics
  fastify.get('/stats', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    
    const topics = await prisma.spacedReview.findMany({
      where: { userId }
    })
    
    const today = getISTDate()
    const dueToday = topics.filter(t => 
      t.nextReview.toDateString() === today.toDateString() && 
      t.masteryLevel !== 'MASTERED'
    ).length
    
    const overdue = topics.filter(t => 
      t.nextReview < today && 
      t.masteryLevel !== 'MASTERED'
    ).length
    
    const stats = {
      totalTopics: topics.length,
      dueToday,
      overdue,
      mastered: topics.filter(t => t.masteryLevel === 'MASTERED').length,
      learning: topics.filter(t => t.masteryLevel === 'LEARNING').length,
      reviewing: topics.filter(t => t.masteryLevel === 'REVIEWING').length,
      averageAccuracy: topics.length > 0 
        ? Math.round(topics.reduce((sum, t) => sum + t.accuracyScore, 0) / topics.length)
        : 0,
      bySubject: topics.reduce((acc, topic) => {
        if (!acc[topic.subjectType]) {
          acc[topic.subjectType] = 0
        }
        acc[topic.subjectType]++
        return acc
      }, {} as Record<string, number>)
    }
    
    return reply.send({
      success: true,
      data: stats
    })
  })
}