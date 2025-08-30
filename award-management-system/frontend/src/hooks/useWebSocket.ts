// React Hook for WebSocket Management
// 管理WebSocket连接和文档解析状态更新

import { useEffect, useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { websocketService } from '../services/websocketService';

interface UseWebSocketOptions {
  // 是否自动连接
  autoConnect?: boolean;
  // 要监听的文档ID列表
  documentIds?: number[];
}

interface DocumentParsingUpdate {
  documentId: number;
  sessionToken?: string;
  metadata?: {
    awards_found?: number;
    classifications_found?: number;
    processing_time?: number;
  };
}

interface DocumentParsingFailure {
  documentId: number;
  error?: string;
}

export const useWebSocket = (options: UseWebSocketOptions = {}) => {
  const { autoConnect = true, documentIds = [] } = options;
  const queryClient = useQueryClient();
  const connectedRef = useRef(false);
  const documentRoomsRef = useRef<Set<number>>(new Set());

  // 处理文档解析完成
  const handleParsingComplete = useCallback((data: DocumentParsingUpdate) => {
    console.log('Document parsing completed:', data);
    
    // 刷新文档列表查询
    queryClient.invalidateQueries({ queryKey: ['documents'] });
    
    // 刷新特定文档的查询
    queryClient.invalidateQueries({ 
      queryKey: ['document', data.documentId] 
    });
    
    // 如果有sessionToken，预取增强解析预览数据
    if (data.sessionToken) {
      queryClient.prefetchQuery({
        queryKey: ['enhanced-parsing-preview', data.sessionToken],
        staleTime: 5 * 60 * 1000 // 5分钟
      });
    }
  }, [queryClient]);

  // 处理文档解析失败
  const handleParsingFailure = useCallback((data: DocumentParsingFailure) => {
    console.log('Document parsing failed:', data);
    
    // 刷新文档列表查询
    queryClient.invalidateQueries({ queryKey: ['documents'] });
    
    // 刷新特定文档的查询
    queryClient.invalidateQueries({ 
      queryKey: ['document', data.documentId] 
    });
  }, [queryClient]);

  // 处理解析会话更新
  const handleSessionUpdate = useCallback((data: any) => {
    console.log('Parsing session updated:', data);
    
    // 刷新相关的增强解析预览查询
    if (data.sessionToken) {
      queryClient.invalidateQueries({ 
        queryKey: ['enhanced-parsing-preview', data.sessionToken] 
      });
    }
  }, [queryClient]);

  // 处理文档列表更新
  const handleDocumentListUpdate = useCallback((data: any) => {
    console.log('Document list updated:', data);
    
    // 刷新文档列表查询
    queryClient.invalidateQueries({ queryKey: ['documents'] });
    
    // 如果有特定文档ID，也刷新该文档的查询
    if (data.documentId) {
      queryClient.invalidateQueries({ 
        queryKey: ['document', data.documentId] 
      });
    }
  }, [queryClient]);

  // 连接WebSocket
  const connect = useCallback(() => {
    if (connectedRef.current) return;
    
    websocketService.connect();
    
    // 设置事件监听器
    websocketService.on('document_parsing_complete', handleParsingComplete);
    websocketService.on('document_parsing_failed', handleParsingFailure);
    websocketService.on('parsing_session_update', handleSessionUpdate);
    websocketService.on('document_list_update', handleDocumentListUpdate);
    
    websocketService.on('connected', () => {
      console.log('WebSocket connected successfully');
      connectedRef.current = true;
      
      // 重新加入之前的文档房间
      documentRoomsRef.current.forEach(documentId => {
        websocketService.joinDocumentRoom(documentId);
      });
    });
    
    websocketService.on('disconnected', () => {
      console.log('WebSocket disconnected');
      connectedRef.current = false;
    });
    
    connectedRef.current = true;
  }, [handleParsingComplete, handleParsingFailure, handleSessionUpdate]);

  // 断开WebSocket
  const disconnect = useCallback(() => {
    websocketService.off('document_parsing_complete', handleParsingComplete);
    websocketService.off('document_parsing_failed', handleParsingFailure);
    websocketService.off('parsing_session_update', handleSessionUpdate);
    websocketService.off('document_list_update', handleDocumentListUpdate);
    websocketService.off('connected');
    websocketService.off('disconnected');
    
    websocketService.disconnect();
    connectedRef.current = false;
    documentRoomsRef.current.clear();
  }, [handleParsingComplete, handleParsingFailure, handleSessionUpdate, handleDocumentListUpdate]);

  // 加入文档房间
  const joinDocumentRoom = useCallback((documentId: number) => {
    documentRoomsRef.current.add(documentId);
    if (websocketService.connected) {
      websocketService.joinDocumentRoom(documentId);
    }
  }, []);

  // 离开文档房间
  const leaveDocumentRoom = useCallback((documentId: number) => {
    documentRoomsRef.current.delete(documentId);
    if (websocketService.connected) {
      websocketService.leaveDocumentRoom(documentId);
    }
  }, []);

  // 批量加入文档房间
  const joinDocumentRooms = useCallback((documentIds: number[]) => {
    documentIds.forEach(id => joinDocumentRoom(id));
  }, [joinDocumentRoom]);

  // 批量离开文档房间
  const leaveDocumentRooms = useCallback((documentIds: number[]) => {
    documentIds.forEach(id => leaveDocumentRoom(id));
  }, [leaveDocumentRoom]);

  // 初始化效果
  useEffect(() => {
    if (autoConnect) {
      connect();
    }

    // 清理函数
    return () => {
      disconnect();
    };
  }, [autoConnect, connect, disconnect]);

  // 处理文档ID变化
  useEffect(() => {
    if (documentIds.length > 0) {
      joinDocumentRooms(documentIds);
    }

    // 清理函数：离开之前的房间
    return () => {
      if (documentIds.length > 0) {
        leaveDocumentRooms(documentIds);
      }
    };
  }, [documentIds, joinDocumentRooms, leaveDocumentRooms]);

  return {
    connected: websocketService.connected,
    connect,
    disconnect,
    joinDocumentRoom,
    leaveDocumentRoom,
    joinDocumentRooms,
    leaveDocumentRooms
  };
};

export default useWebSocket;