import { FastifyInstance } from 'fastify'
import { v4 as uuidv4 } from 'uuid'
import { prisma } from '@gate-tracker/database'
import { websocketService } from './service'
import { cacheService, cacheKeys } from '../utils/redis'

export async function websocketHandler(fastify: FastifyInstance) {
  // Add authentication hook for WebSocket connections
  fastify.addHook('preValidation', async (request: any, reply) => {
    // Only apply to WebSocket routes that need authentication
    if (request.url.includes('/student')) {
      const token = request.query.token as string
      if (!token) {
        reply.code(401).send({ error: 'Authentication required' })
        return
      }

      try {
        const decoded = fastify.jwt.verify(token) as any
        request.user = decoded
      } catch (error) {
        reply.code(401).send({ error: 'Invalid token' })
        return
      }
    }
  })

  // Student WebSocket connection (now pre-authenticated)
  fastify.get('/student', { websocket: true }, async (connection, request: any) => {
    const connectionId = uuidv4()
    const userId = request.user.userId
    
    // Connection is already authenticated via preValidation hook
    websocketService.addConnection(connectionId, {
      socket: connection.socket,
      userId,
      type: 'student',
    })
    
    // Send authentication success immediately
    connection.socket.send(JSON.stringify({
      type: 'AUTH_SUCCESS',
      message: 'Connected successfully',
      userId,
    }))
    
    // Send any pending girlfriend comments
    try {
      const commentsKey = `comments:${userId}`
      const pendingComments = await cacheService.get(commentsKey)
      if (pendingComments) {
        connection.socket.send(JSON.stringify({
          type: 'GIRLFRIEND_COMMENT',
          data: pendingComments,
        }))
      }
    } catch (error) {
      console.error('Error fetching pending comments:', error)
    }
    
    connection.socket.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString())
        
        if (data.type === 'PING') {
          connection.socket.send(JSON.stringify({
            type: 'PONG',
            timestamp: new Date().toISOString(),
          }))
        } else if (data.type === 'HEARTBEAT') {
          // Keep connection alive
          connection.socket.send(JSON.stringify({
            type: 'HEARTBEAT_ACK',
            timestamp: new Date().toISOString(),
          }))
        }
      } catch (error) {
        console.error('WebSocket message error:', error)
      }
    })
    
    connection.socket.on('close', () => {
      websocketService.removeConnection(connectionId)
    })
    
    connection.socket.on('error', (error) => {
      console.error('WebSocket error:', error)
      websocketService.removeConnection(connectionId)
    })
  })
  
  // Girlfriend WebSocket connection
  fastify.get('/girlfriend/:token', { websocket: true }, async (connection, request) => {
    const connectionId = uuidv4()
    const { token } = request.params as any
    
    try {
      // Validate girlfriend token
      const sharedProgress = await prisma.sharedProgress.findUnique({
        where: { 
          girlfriendToken: token,
          isActive: true,
          revokedAt: null,
          expiresAt: { gt: new Date() }
        },
        include: { user: { select: { name: true } } }
      })
      
      if (!sharedProgress) {
        connection.socket.send(JSON.stringify({
          type: 'AUTH_ERROR',
          message: 'Invalid or expired token',
        }))
        connection.socket.close()
        return
      }
      
      websocketService.addConnection(connectionId, {
        socket: connection.socket,
        girlfriendToken: token,
        type: 'girlfriend',
      })
      
      connection.socket.send(JSON.stringify({
        type: 'AUTH_SUCCESS',
        message: `Connected to ${sharedProgress.user.name}'s progress`,
        data: {
          studentName: sharedProgress.user.name,
          permissions: sharedProgress.permissions,
        },
      }))
      
      // Send current progress summary
      const recentSession = await prisma.studySession.findFirst({
        where: { userId: sharedProgress.userId },
        orderBy: { date: 'desc' },
      })
      
      if (recentSession) {
        connection.socket.send(JSON.stringify({
          type: 'PROGRESS_UPDATE',
          data: {
            type: 'CURRENT_STATUS',
            recentSession,
            timestamp: new Date(),
          },
        }))
      }
      
    } catch (error) {
      console.error('Girlfriend WebSocket auth error:', error)
      connection.socket.send(JSON.stringify({
        type: 'AUTH_ERROR',
        message: 'Authentication failed',
      }))
      connection.socket.close()
      return
    }
    
    connection.socket.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString())
        
        if (data.type === 'COMMENT') {
          // Handle girlfriend comment
          const sharedProgress = await prisma.sharedProgress.findUnique({
            where: { girlfriendToken: token }
          })
          
          if (sharedProgress) {
            const permissions = sharedProgress.permissions as any
            if (permissions.addComments) {
              const comment = {
                id: uuidv4(),
                girlfriendName: sharedProgress.girlfriendName,
                message: data.message,
                timestamp: new Date(),
              }
              
              // Send comment to student
              await websocketService.sendGirlfriendComment(sharedProgress.userId, comment)
              
              // Confirm to girlfriend
              connection.socket.send(JSON.stringify({
                type: 'COMMENT_SENT',
                data: comment,
              }))
            }
          }
        } else if (data.type === 'PING') {
          connection.socket.send(JSON.stringify({
            type: 'PONG',
            timestamp: new Date().toISOString(),
          }))
        }
      } catch (error) {
        console.error('Girlfriend WebSocket message error:', error)
      }
    })
    
    connection.socket.on('close', () => {
      websocketService.removeConnection(connectionId)
    })
    
    connection.socket.on('error', (error) => {
      console.error('Girlfriend WebSocket error:', error)
      websocketService.removeConnection(connectionId)
    })
  })
  
  // WebSocket stats endpoint (for monitoring)
  fastify.get('/stats', async (request, reply) => {
    const stats = websocketService.getConnectionStats()
    return reply.send({
      success: true,
      data: stats,
    })
  })
}