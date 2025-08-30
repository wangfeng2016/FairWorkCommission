// WebSocket Notification Service
// 负责处理实时通知，当文档解析完成时通知前端

import { Server as SocketIOServer } from 'socket.io';
import { logger } from '../utils/logger';

interface DocumentParsingNotification {
  documentId: number;
  status: 'completed' | 'failed';
  sessionToken?: string;
  error?: string;
  metadata?: {
    awards_found?: number;
    classifications_found?: number;
    processing_time?: number;
  };
}

class NotificationService {
  private io: SocketIOServer | null = null;

  /**
   * Initialize the notification service with Socket.IO instance
   */
  initialize(io: SocketIOServer): void {
    this.io = io;
    logger.info('Notification service initialized');
  }

  /**
   * Notify clients about document parsing completion
   */
  notifyDocumentParsingComplete(notification: DocumentParsingNotification): void {
    if (!this.io) {
      logger.warn('Notification service not initialized, skipping notification');
      return;
    }

    const { documentId, status, sessionToken, error, metadata } = notification;
    
    // Send notification to all clients in the document room
    const roomName = `document-${documentId}`;
    
    this.io.to(roomName).emit('document_parsing_complete', {
      documentId,
      status,
      sessionToken,
      error,
      metadata
    });
    
    // Also send to all connected clients (for general document list updates)
    this.io.emit('document_list_update', {
      type: 'document-status-changed',
      documentId,
      status,
      timestamp: new Date().toISOString()
    });

    logger.info(`Document parsing notification sent for document ${documentId}: ${status}`);
  }

  /**
   * Notify clients about parsing session updates
   */
  notifyParsingSessionUpdate(sessionToken: string, data: any): void {
    if (!this.io) {
      logger.warn('Notification service not initialized, skipping notification');
      return;
    }

    const notificationData = {
      type: 'parsing-session-update',
      sessionToken,
      data,
      timestamp: new Date().toISOString()
    };

    // Send to all clients (parsing session updates are global)
    this.io.emit('parsing_session_update', notificationData);
    
    logger.info(`Parsing session update notification sent for session ${sessionToken}`);
  }

  /**
   * Send a general notification to all connected clients
   */
  broadcast(event: string, data: any): void {
    if (!this.io) {
      logger.warn('Notification service not initialized, skipping broadcast');
      return;
    }

    this.io.emit(event, {
      ...data,
      timestamp: new Date().toISOString()
    });

    logger.info(`Broadcast notification sent: ${event}`);
  }

  /**
   * Send notification to specific room
   */
  notifyRoom(room: string, event: string, data: any): void {
    if (!this.io) {
      logger.warn('Notification service not initialized, skipping room notification');
      return;
    }

    this.io.to(room).emit(event, {
      ...data,
      timestamp: new Date().toISOString()
    });

    logger.info(`Room notification sent to ${room}: ${event}`);
  }

  /**
   * Get the number of connected clients
   */
  getConnectedClientsCount(): number {
    if (!this.io) {
      return 0;
    }
    return this.io.engine.clientsCount;
  }

  /**
   * Get the number of clients in a specific room
   */
  async getRoomClientsCount(room: string): Promise<number> {
    if (!this.io) {
      return 0;
    }
    
    const sockets = await this.io.in(room).fetchSockets();
    return sockets.length;
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
export default notificationService;