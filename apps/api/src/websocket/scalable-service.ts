import { Server } from 'socket.io';
import { publisher, subscriber } from '../redis';

export class ScalableWebSocketService {
  private io: Server;
  private userSockets = new Map<string, Set<string>>(); // userId -> socketIds

  constructor(io: Server) {
    this.io = io;
    this.setupRedisSubscription();
  }

  private setupRedisSubscription() {
    // Subscribe to user-specific channels
    subscriber.psubscribe('ws:user:*');
    
    subscriber.on('pmessage', (pattern, channel, message) => {
      const userId = channel.split(':')[2];
      const data = JSON.parse(message);
      this.sendToLocalUser(userId, data);
    });
  }

  // Send to user across all server instances
  async notifyUser(userId: string, data: any) {
    await publisher.publish(`ws:user:${userId}`, JSON.stringify(data));
  }

  // Send to local connections only
  private sendToLocalUser(userId: string, data: any) {
    const socketIds = this.userSockets.get(userId);
    if (socketIds) {
      socketIds.forEach(socketId => {
        this.io.to(socketId).emit('notification', data);
      });
    }
  }

  // Connection management
  addConnection(userId: string, socketId: string) {
    if (!this.userSockets.has(userId)) {
      this.userSockets.set(userId, new Set());
    }
    this.userSockets.get(userId)!.add(socketId);
  }

  removeConnection(userId: string, socketId: string) {
    const sockets = this.userSockets.get(userId);
    if (sockets) {
      sockets.delete(socketId);
      if (sockets.size === 0) {
        this.userSockets.delete(userId);
      }
    }
  }

  // Business logic notifications
  async notifyStudyCompleted(userId: string, session: any) {
    await this.notifyUser(userId, {
      type: 'STUDY_COMPLETED',
      data: session
    });
  }

  async notifyAchievementUnlocked(userId: string, achievement: any) {
    await this.notifyUser(userId, {
      type: 'ACHIEVEMENT_UNLOCKED',
      data: achievement
    });
  }

  async notifyPDFReady(userId: string, pdfUrl: string) {
    await this.notifyUser(userId, {
      type: 'PDF_READY',
      data: { pdfUrl }
    });
  }

  async notifyGirlfriendUpdate(userId: string, update: any) {
    await this.notifyUser(userId, {
      type: 'GIRLFRIEND_UPDATE',
      data: update
    });
  }
}