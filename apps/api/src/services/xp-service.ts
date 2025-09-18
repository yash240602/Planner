import { prisma } from '@gate-tracker/database'
import { websocketService } from '../websocket/service'

interface XPEvent {
  userId: string
  type: 'STUDY_BLOCK' | 'PERFECT_RETRIEVAL' | 'MOCK_TEST' | 'STREAK_BONUS' | 'ACHIEVEMENT_BONUS'
  points: number
  metadata?: any
}

interface UserLevel {
  level: number
  title: string
  minXP: number
  maxXP: number
  color: string
  badge: string
}

class XPService {
  private readonly XP_VALUES = {
    STUDY_BLOCK: 10,
    PERFECT_RETRIEVAL: 25,
    MOCK_TEST: 50,
    STREAK_BONUS: 5, // per day in streak
    ACHIEVEMENT_BONUS: 100,
  }

  private readonly LEVELS: UserLevel[] = [
    { level: 1, title: 'Beginner', minXP: 0, maxXP: 99, color: '#6B7280', badge: '🌱' },
    { level: 2, title: 'Student', minXP: 100, maxXP: 299, color: '#3B82F6', badge: '📚' },
    { level: 3, title: 'Learner', minXP: 300, maxXP: 599, color: '#10B981', badge: '🎓' },
    { level: 4, title: 'Scholar', minXP: 600, maxXP: 999, color: '#F59E0B', badge: '📖' },
    { level: 5, title: 'Expert', minXP: 1000, maxXP: 1599, color: '#EF4444', badge: '🔬' },
    { level: 6, title: 'Master', minXP: 1600, maxXP: 2499, color: '#8B5CF6', badge: '🧠' },
    { level: 7, title: 'Guru', minXP: 2500, maxXP: 3999, color: '#EC4899', badge: '🧙‍♂️' },
    { level: 8, title: 'Legend', minXP: 4000, maxXP: 6499, color: '#F97316', badge: '⭐' },
    { level: 9, title: 'Champion', minXP: 6500, maxXP: 9999, color: '#84CC16', badge: '🏆' },
    { level: 10, title: 'GATE Master', minXP: 10000, maxXP: Infinity, color: '#FFD700', badge: '👑' },
  ]

  async awardXP(event: XPEvent): Promise<{ levelUp: boolean; newLevel?: UserLevel; totalXP: number }> {
    try {
      // Get current user XP
      const userXP = await this.getUserXP(event.userId)
      const points = this.calculatePoints(event)
      const newTotalXP = userXP.totalXP + points

      // Update user XP in database (you might want to create a separate XP table)
      await this.updateUserXP(event.userId, newTotalXP, event)

      // Check for level up
      const currentLevel = this.getLevelFromXP(userXP.totalXP)
      const newLevel = this.getLevelFromXP(newTotalXP)
      const levelUp = newLevel.level > currentLevel.level

      if (levelUp) {
        // Award level up achievement
        await this.awardLevelUpAchievement(event.userId, newLevel)
        
        // Notify via WebSocket
        await websocketService.notifyStudent(event.userId, {
          type: 'LEVEL_UP',
          level: newLevel,
          totalXP: newTotalXP,
        })

        // Notify girlfriend
        await websocketService.notifyGirlfriend(event.userId, {
          type: 'LEVEL_UP',
          level: newLevel,
          totalXP: newTotalXP,
        })
      }

      // Notify XP gain
      await websocketService.notifyStudent(event.userId, {
        type: 'XP_GAINED',
        points,
        totalXP: newTotalXP,
        event: event.type,
      })

      return {
        levelUp,
        newLevel: levelUp ? newLevel : undefined,
        totalXP: newTotalXP,
      }
    } catch (error) {
      console.error('Error awarding XP:', error)
      return { levelUp: false, totalXP: 0 }
    }
  }

  private calculatePoints(event: XPEvent): number {
    let basePoints = this.XP_VALUES[event.type] || 0

    // Apply multipliers based on metadata
    if (event.metadata) {
      switch (event.type) {
        case 'STUDY_BLOCK':
          // Bonus for longer sessions
          if (event.metadata.duration >= 45) {
            basePoints += 5
          }
          break
        case 'PERFECT_RETRIEVAL':
          // Bonus for difficult topics
          if (event.metadata.difficulty === 'hard') {
            basePoints += 10
          }
          break
        case 'STREAK_BONUS':
          // Exponential bonus for longer streaks
          const streakDays = event.metadata.streakDays || 1
          basePoints = Math.min(streakDays * 5, 50) // Cap at 50 points
          break
      }
    }

    return basePoints
  }

  private async getUserXP(userId: string): Promise<{ totalXP: number; level: UserLevel }> {
    // This could be stored in a separate UserXP table for better performance
    // For now, we'll calculate from achievements and study sessions
    
    const [studySessions, achievements] = await Promise.all([
      prisma.studySession.findMany({
        where: { userId },
        select: { studyBlocks: true, totalMinutes: true }
      }),
      prisma.achievement.findMany({
        where: { userId },
        select: { badgeType: true, streakCount: true }
      })
    ])

    let totalXP = 0

    // XP from study blocks
    const totalBlocks = studySessions.reduce((sum, session) => sum + session.studyBlocks, 0)
    totalXP += totalBlocks * this.XP_VALUES.STUDY_BLOCK

    // XP from achievements
    totalXP += achievements.length * this.XP_VALUES.ACHIEVEMENT_BONUS

    // XP from streaks
    const maxStreak = Math.max(...achievements.map(a => a.streakCount), 0)
    if (maxStreak > 0) {
      totalXP += maxStreak * this.XP_VALUES.STREAK_BONUS
    }

    const level = this.getLevelFromXP(totalXP)

    return { totalXP, level }
  }

  private getLevelFromXP(xp: number): UserLevel {
    for (let i = this.LEVELS.length - 1; i >= 0; i--) {
      if (xp >= this.LEVELS[i].minXP) {
        return this.LEVELS[i]
      }
    }
    return this.LEVELS[0] // Default to level 1
  }

  private async updateUserXP(userId: string, totalXP: number, event: XPEvent): Promise<void> {
    // In a real implementation, you'd have a UserXP table
    // For now, we'll just log the XP event
    console.log(`User ${userId} gained ${event.points} XP for ${event.type}. Total: ${totalXP}`)
    
    // You could create an XP log table:
    // await prisma.xpLog.create({
    //   data: {
    //     userId,
    //     eventType: event.type,
    //     points: event.points,
    //     totalXP,
    //     metadata: event.metadata,
    //   }
    // })
  }

  private async awardLevelUpAchievement(userId: string, level: UserLevel): Promise<void> {
    try {
      await prisma.achievement.create({
        data: {
          userId,
          badgeType: 'LEVEL_UP' as any, // You'd need to add this to your enum
          streakCount: level.level,
          celebrationMessage: `🎉 Level Up! You've reached ${level.title} (Level ${level.level})! ${level.badge}`,
        }
      })
    } catch (error) {
      console.error('Error awarding level up achievement:', error)
    }
  }

  async getUserLevel(userId: string): Promise<UserLevel & { totalXP: number; progress: number }> {
    const userXP = await this.getUserXP(userId)
    const level = userXP.level
    
    // Calculate progress to next level
    const progress = level.maxXP === Infinity 
      ? 100 
      : ((userXP.totalXP - level.minXP) / (level.maxXP - level.minXP)) * 100

    return {
      ...level,
      totalXP: userXP.totalXP,
      progress: Math.min(progress, 100),
    }
  }

  async getLeaderboard(limit: number = 10): Promise<Array<{
    userId: string
    userName: string
    level: UserLevel
    totalXP: number
  }>> {
    // Get all users and calculate their XP
    const users = await prisma.user.findMany({
      select: { id: true, name: true },
      take: 100, // Limit for performance
    })

    const leaderboard = await Promise.all(
      users.map(async (user) => {
        const userXP = await this.getUserXP(user.id)
        return {
          userId: user.id,
          userName: user.name,
          level: userXP.level,
          totalXP: userXP.totalXP,
        }
      })
    )

    // Sort by XP and return top users
    return leaderboard
      .sort((a, b) => b.totalXP - a.totalXP)
      .slice(0, limit)
  }

  // Helper methods for awarding XP
  async awardStudyBlockXP(userId: string, duration: number): Promise<void> {
    await this.awardXP({
      userId,
      type: 'STUDY_BLOCK',
      points: this.XP_VALUES.STUDY_BLOCK,
      metadata: { duration },
    })
  }

  async awardPerfectRetrievalXP(userId: string, difficulty: 'easy' | 'medium' | 'hard'): Promise<void> {
    await this.awardXP({
      userId,
      type: 'PERFECT_RETRIEVAL',
      points: this.XP_VALUES.PERFECT_RETRIEVAL,
      metadata: { difficulty },
    })
  }

  async awardStreakBonusXP(userId: string, streakDays: number): Promise<void> {
    await this.awardXP({
      userId,
      type: 'STREAK_BONUS',
      points: this.XP_VALUES.STREAK_BONUS,
      metadata: { streakDays },
    })
  }

  async awardAchievementBonusXP(userId: string, achievementType: string): Promise<void> {
    await this.awardXP({
      userId,
      type: 'ACHIEVEMENT_BONUS',
      points: this.XP_VALUES.ACHIEVEMENT_BONUS,
      metadata: { achievementType },
    })
  }

  getAllLevels(): UserLevel[] {
    return this.LEVELS
  }
}

export const xpService = new XPService()