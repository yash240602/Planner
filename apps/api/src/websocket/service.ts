import { FastifyInstance } from 'fastify'
import { prisma } from '@gate-tracker/database'
import { cacheService, cacheKeys } from '../utils/redis'

interface WebSocketConnection {
  socket: any
  userId?: string
  girlfriendToken?: string
  type: 'student' | 'girlfriend'
}

class WebSocketService {
  private connections: Map<string, WebSocketConnection> = new Map()
  
  addConnection(connectionId: string, connection: WebSocketConnection) {
    this.connections.set(connectionId, connection)
    console.log(`WebSocket connection added: ${connectionId} (${connection.type})`)
  }
  
  removeConnection(connectionId: string) {
    this.connections.delete(connectionId)
    console.log(`WebSocket connection removed: ${connectionId}`)
  }
  
  async notifyStudent(userId: string, message: any) {
    const studentConnections = Array.from(this.connections.values())
      .filter(conn => conn.type === 'student' && conn.userId === userId)
    
    for (const connection of studentConnections) {
      try {
        connection.socket.send(JSON.stringify({
          type: 'NOTIFICATION',
          data: message,
          timestamp: new Date().toISOString(),
        }))
      } catch (error) {
        console.error('Error sending message to student:', error)
      }
    }
  }
  
  async notifyGirlfriend(userId: string, message: any) {
    // Find active girlfriend sharing for this user
    const activeShare = await prisma.sharedProgress.findFirst({
      where: {
        userId,
        isActive: true,
        revokedAt: null,
        expiresAt: { gt: new Date() }
      }
    })
    
    if (!activeShare) return
    
    const girlfriendConnections = Array.from(this.connections.values())
      .filter(conn => 
        conn.type === 'girlfriend' && 
        conn.girlfriendToken === activeShare.girlfriendToken
      )
    
    for (const connection of girlfriendConnections) {
      try {
        connection.socket.send(JSON.stringify({
          type: 'PROGRESS_UPDATE',
          data: {
            studentName: await this.getStudentName(userId),
            ...message,
          },
          timestamp: new Date().toISOString(),
        }))
      } catch (error) {
        console.error('Error sending message to girlfriend:', error)
      }
    }
  }
  
  async broadcastAchievement(userId: string, achievement: any) {
    // Notify student
    await this.notifyStudent(userId, {
      type: 'ACHIEVEMENT_EARNED',
      achievement,
    })
    
    // Notify girlfriend
    await this.notifyGirlfriend(userId, {
      type: 'ACHIEVEMENT_EARNED',
      achievement,
    })
  }
  
  async broadcastStreakUpdate(userId: string, streakData: any) {
    // Notify student
    await this.notifyStudent(userId, {
      type: 'STREAK_UPDATED',
      streak: streakData,
    })
    
    // Notify girlfriend
    await this.notifyGirlfriend(userId, {
      type: 'STREAK_UPDATED',
      streak: streakData,
    })
  }
  
  async sendGirlfriendComment(userId: string, comment: any) {
    await this.notifyStudent(userId, {
      type: 'GIRLFRIEND_COMMENT',
      comment,
    })
  }
  
  private async getStudentName(userId: string): Promise<string> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true }
    })
    return user?.name || 'Student'
  }
  
  getConnectionStats() {
    const stats = {
      total: this.connections.size,
      students: 0,
      girlfriends: 0,
    }
    
    for (const connection of this.connections.values()) {
      if (connection.type === 'student') {
        stats.students++
      } else if (connection.type === 'girlfriend') {
        stats.girlfriends++
      }
    }
    
    return stats
  }
}

export const websocketService = new WebSocketService()