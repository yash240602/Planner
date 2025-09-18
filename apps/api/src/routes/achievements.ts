import { FastifyInstance } from 'fastify'
import { achievementService } from '../services/achievement-service'

export async function achievementRoutes(fastify: FastifyInstance) {
  // Get user achievements
  fastify.get('/', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    
    const achievements = await achievementService.getUserAchievements(userId)
    
    return reply.send({
      success: true,
      data: achievements
    })
  })
  
  // Get achievement statistics
  fastify.get('/stats', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    
    const stats = await achievementService.getAchievementStats(userId)
    
    return reply.send({
      success: true,
      data: stats
    })
  })
  
  // Manually trigger achievement check (for testing/debugging)
  fastify.post('/check', {
    preHandler: [fastify.authenticate]
  }, async (request: any, reply) => {
    const userId = request.user.userId
    
    const newAchievements = await achievementService.checkAndAwardAchievements(userId)
    
    return reply.send({
      success: true,
      data: {
        newAchievements,
        count: newAchievements.length,
      },
      message: newAchievements.length > 0 
        ? `Congratulations! You earned ${newAchievements.length} new achievement(s)!`
        : 'No new achievements at this time. Keep studying!'
    })
  })
}