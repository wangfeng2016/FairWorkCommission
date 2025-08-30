// WebSocket Service for Real-time Notifications
// 处理文档解析完成的实时通知

import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { message } from 'antd';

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

class WebSocketService {
  private socket: Socket | null = null;
  private isConnected = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;

  // 事件监听器
  private listeners: {
    [event: string]: Array<(...args: any[]) => void>;
  } = {};

  /**
   * 连接到WebSocket服务器
   */
  connect(): void {
    if (this.socket?.connected) {
      return;
    }

    const serverUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:8000';
    
    this.socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      timeout: 20000,
      forceNew: true
    });

    this.setupEventHandlers();
  }

  /**
   * 设置事件处理器
   */
  private setupEventHandlers(): void {
    if (!this.socket) return;

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this.isConnected = true;
      this.reconnectAttempts = 0;
      
      // 触发连接事件
      this.emit('connected');
    });

    this.socket.on('disconnect', (reason: string) => {
      console.log('WebSocket disconnected:', reason);
      this.isConnected = false;
      
      // 触发断开连接事件
      this.emit('disconnected', reason);
      
      // 自动重连
      this.handleReconnect();
    });

    this.socket.on('connect_error', (error: Error) => {
      console.error('WebSocket connection error:', error);
      this.handleReconnect();
    });

    // 监听文档解析完成通知
    this.socket.on('document_parsing_complete', (notification: DocumentParsingNotification) => {
      console.log('Received parsing notification:', notification);
      this.handleParsingNotification(notification);
    });

    // 监听解析会话更新
    this.socket.on('parsing_session_update', (data: any) => {
      console.log('Received session update:', data);
      this.emit('parsing_session_update', data);
    });

    // 监听文档列表更新
    this.socket.on('document_list_update', (data: any) => {
      console.log('Received document list update:', data);
      this.emit('document_list_update', data);
    });
  }

  /**
   * 处理解析完成通知
   */
  private handleParsingNotification(notification: DocumentParsingNotification): void {
    const { documentId, status, sessionToken, error, metadata } = notification;

    if (status === 'completed') {
      message.success({
        content: `Document ${documentId} parsing completed successfully!`,
        duration: 5,
        key: `parsing-${documentId}`
      });
      
      // 触发解析完成事件
      this.emit('document_parsing_complete', {
        documentId,
        sessionToken,
        metadata
      });
    } else if (status === 'failed') {
      message.error({
        content: `Document ${documentId} parsing failed: ${error || 'Unknown error'}`,
        duration: 8,
        key: `parsing-${documentId}`
      });
      
      // 触发解析失败事件
      this.emit('document_parsing_failed', {
        documentId,
        error
      });
    }
  }

  /**
   * 处理重连逻辑
   */
  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`Attempting to reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      if (!this.isConnected) {
        this.connect();
      }
    }, delay);
  }

  /**
   * 加入文档房间（用于接收特定文档的通知）
   */
  joinDocumentRoom(documentId: number): void {
    if (this.socket?.connected) {
      this.socket.emit('join_document_room', documentId);
      console.log(`Joined document room: ${documentId}`);
    }
  }

  /**
   * 离开文档房间
   */
  leaveDocumentRoom(documentId: number): void {
    if (this.socket?.connected) {
      this.socket.emit('leave_document_room', documentId);
      console.log(`Left document room: ${documentId}`);
    }
  }

  /**
   * 添加事件监听器
   */
  on(event: string, callback: (...args: any[]) => void): void {
    if (!this.listeners[event]) {
      this.listeners[event] = [];
    }
    this.listeners[event].push(callback);
  }

  /**
   * 移除事件监听器
   */
  off(event: string, callback?: (...args: any[]) => void): void {
    if (!this.listeners[event]) return;
    
    if (callback) {
      this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
    } else {
      this.listeners[event] = [];
    }
  }

  /**
   * 触发事件
   */
  private emit(event: string, ...args: any[]): void {
    if (this.listeners[event]) {
      this.listeners[event].forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in event listener for ${event}:`, error);
        }
      });
    }
  }

  /**
   * 断开连接
   */
  disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }

  /**
   * 获取连接状态
   */
  get connected(): boolean {
    return this.isConnected && this.socket?.connected === true;
  }
}

// 导出单例实例
export const websocketService = new WebSocketService();
export default websocketService;