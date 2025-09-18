import { prisma } from '@gate-tracker/database'
import { calculateStreak, shouldEarnAchievement } from '@gate-tracker/shared'
import { websocketService } from '../websocket/service'
import { cacheService, cacheKeys } from '../utils/redis'
import { xpService } from './xp-service'

class AchievementService {
  async checkAndAwardAchievements(userId: string) {
    try {
      // Get user's study sessions for streak calculation
      const sessions = await prisma.studySession.findMany({
        where: { userId },
        orderBy: { date: 'desc' },
        take: 60, // Last 60 days should be enough for most calculations
      })
      
      // Get existing achievements
      const existingAchievements = await prisma.achievement.findMany({
        where: { userId },
      })
      
      const currentStreak = calculateStreak(sessions)
      const recentSessions = sessions.slice(0, 7) // Last 7 days
      
      // Calculate various metrics
      const morningStudySessions = recentSessions.filter(s => {
        const hour = new Date(s.createdAt).getHours()
        return hour >= 5 && hour <= 9
      }).length
      
      const gymSessions = sessions.filter(s => s.gymTiming !== 'NONE').length
      
      const perfectWeek = recentSessions.length === 7 && 
        recentSessions.every(s => s.studyBlocks >= 4) // At least 4 blocks per day
      
      const currentData = {
        streak: currentStreak,
        morningStudySessions,
        gymSessions,
        perfectWeek,
        totalSessions: sessions.length,
      }
      
      // Check for each achievement type
      const achievementTypes = [
        'STREAK_7',
        'STREAK_30',
        'PERFECT_WEEK',
        'EARLY_BIRD',
        'GYM_WARRIOR',
        'CONSISTENCY_KING',
      ]
      
      const newAchievements = []
      
      for (const badgeType of achievementTypes) {
        if (shouldEarnAchievement(badgeType, currentData, existingAchievements)) {
          const achievement = await this.awardAchievement(userId, badgeType, currentData)
          if (achievement) {
            newAchievements.push(achievement)
          }
        }
      }
      
      // Clear achievements cache
      await cacheService.del(cacheKeys.achievements(userId))
      
      // Notify via WebSocket if new achievements were earned
      for (const achievement of newAchievements) {
        await websocketService.broadcastAchievement(userId, achievement)
      }
      
      return newAchievements
    } catch (error) {
      console.error('Error checking achievements:', error)
      return []
    }
  }
  
  private async awardAchievement(userId: string, badgeType: string, currentData: any) {
    try {
      const celebrationMessages = {
        STREAK_7: `🔥 Amazing! You've maintained a 7-day study streak! Keep the momentum going!`,
        STREAK_30: `🏆 Incredible! 30 days of consistent studying! You're unstoppable!`,
        PERFECT_WEEK: `⭐ Perfect Week! You completed all your study goals this week!`,
        EARLY_BIRD: `🌅 Early Bird! You're crushing it with those morning study sessions!`,
        GYM_WARRIOR: `💪 Gym Warrior! You're balancing fitness and studies like a pro!`,
        CONSISTENCY_KING: `👑 Consistency King! Your dedication is truly inspiring!`,
      }

      // Calculate XP reward based on achievement rarity
      const xpRewards = {
        STREAK_7: 100,
        STREAK_30: 300,
        PERFECT_WEEK: 150,
        EARLY_BIRD: 75,
        GYM_WARRIOR: 125,
        CONSISTENCY_KING: 250,
      }
      
      const xpReward = xpRewards[badgeType as keyof typeof xpRewards] || 100
      
      const achievement = await prisma.achievement.create({
        data: {
          userId,
          badgeType: badgeType as any,
          streakCount: currentData.streak || 0,
          celebrationMessage: celebrationMessages[badgeType as keyof typeof celebrationMessages],
          xpReward,
        }
      })

      // Award XP for the achievement
      await xpService.awardAchievementXP(userId, badgeType)
      
      console.log(`🎉 Achievement awarded: ${badgeType} to user ${userId} (+${xpReward} XP)`)
      return achievement
    } catch (error) {
      console.error('Error awarding achievement:', error)
      return null
    }
  }
  
  async getUserAchievements(userId: string) {
    // Try cache first
    const cached = await cacheService.get(cacheKeys.achievements(userId))
    if (cached) {
      return cached
    }
    
    const achievements = await prisma.achievement.findMany({
      where: { userId },
      orderBy: { earnedAt: 'desc' },
    })
    
    // Cache for 1 hour
    await cacheService.set(cacheKeys.achievements(userId), achievements, 3600)
    
    return achievements
  }
  
  async getAchievementStats(userId: string) {
    const achievements = await this.getUserAchievements(userId)
    
    const stats = {
      total: achievements.length,
      byType: {} as Record<string, number>,
      recent: achievements.slice(0, 5),
      maxStreak: Math.max(...achievements.map(a => a.streakCount), 0),
    }
    
    // Count by type
    for (const achievement of achievements) {
      stats.byType[achievement.badgeType] = (stats.byType[achievement.badgeType] || 0) + 1
    }
    
    return stats
  }
}

export const achievementService = new AchievementService()