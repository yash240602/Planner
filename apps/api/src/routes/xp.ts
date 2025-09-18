import { FastifyInstance } from 'fastify'
import { xpService } from '../services/xp-service'

export async function xpRoutes(fastify: FastifyInstance) {
  // Get user XP stats
  fastify.get('/stats', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    
    const stats = await xpService.getUserXPStats(userId)
    
    return reply.send({
      success: true,
      data: stats
    })
  })

  // Get XP leaderboard
  fastify.get('/leaderboard', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const { limit = 10 } = request.query
    
    const leaderboard = await xpService.getLeaderboard(parseInt(limit))
    
    return reply.send({
      success: true,
      data: leaderboard
    })
  })

  // Manual XP award (for testing/admin)
  fastify.post('/award', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    const { action, multiplier = 1 } = request.body
    
    if (!action) {
      return reply.status(400).send({
        success: false,
        error: 'Action is required'
      })
    }
    
    const result = await xpService.awardXP(userId, action, multiplier)
    
    return reply.send({
      success: true,
      data: result,
      message: `Awarded ${result.xpAwarded} XP for ${action}`
    })
  })
}