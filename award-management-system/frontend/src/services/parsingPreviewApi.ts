// PDF解析预览API服务
// 处理与解析预览相关的HTTP请求

import { 
  ParsingSession, 
  PendingAward, 
  PendingClassification, 
  PendingRule, 
  BatchOperation, 
  SessionStats,
  ItemType,
  ApiResponse 
} from '../types';
import { apiClient } from './api';

const BASE_URL = '/api/v1/parsing-preview';

export const parsingPreviewApi = {
  // 创建解析预览会话
  createSession: async (formData: FormData): Promise<ApiResponse<ParsingSession>> => {
    const response = await apiClient.post(`${BASE_URL}/sessions`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  // 获取解析会话详情
  getSession: async (sessionToken: string): Promise<ApiResponse<{
    session: ParsingSession;
    awards: PendingAward[];
    classifications: PendingClassification[];
    rules: PendingRule[];
  }>> => {
    const response = await apiClient.get(`${BASE_URL}/sessions/${sessionToken}`);
    return response.data;
  },

  // 获取会话统计信息
  getSessionStats: async (sessionToken: string): Promise<ApiResponse<SessionStats>> => {
    const response = await apiClient.get(`${BASE_URL}/sessions/${sessionToken}/stats`);
    return response.data;
  },

  // 更新待确认项目
  updateItem: async (
    sessionToken: string,
    itemType: ItemType,
    itemId: number,
    data: Partial<PendingAward | PendingClassification | PendingRule>
  ): Promise<ApiResponse<any>> => {
    const response = await apiClient.put(
      `${BASE_URL}/sessions/${sessionToken}/items/${itemType}/${itemId}`,
      data
    );
    return response.data;
  },

  // 批量操作
  batchOperation: async (
    sessionToken: string,
    operation: BatchOperation
  ): Promise<ApiResponse<any>> => {
    const response = await apiClient.post(
      `${BASE_URL}/sessions/${sessionToken}/batch`,
      operation
    );
    return response.data;
  },

  // 确认解析会话
  confirmSession: async (sessionToken: string): Promise<ApiResponse<{
    awards_created: number;
    classifications_created: number;
    rules_created: number;
  }>> => {
    const response = await apiClient.post(`${BASE_URL}/sessions/${sessionToken}/confirm`);
    return response.data;
  },

  // 取消解析会话
  cancelSession: async (sessionToken: string): Promise<ApiResponse<any>> => {
    const response = await apiClient.post(`${BASE_URL}/sessions/${sessionToken}/cancel`);
    return response.data;
  },

  // 根据文档ID获取解析会话
  getSessionByDocumentId: async (documentId: number): Promise<ApiResponse<{
    session: ParsingSession;
    awards: PendingAward[];
    classifications: PendingClassification[];
    rules: PendingRule[];
  } | null>> => {
    try {
      const response = await apiClient.get(`${BASE_URL}/documents/${documentId}/session`);
      return response.data;
    } catch (error: any) {
      if (error.response?.status === 404) {
        return { success: true, data: null };
      }
      throw error;
    }
  },

  // 按置信度筛选项目
  filterByConfidence: (
    items: (PendingAward | PendingClassification | PendingRule)[],
    minConfidence: number
  ) => {
    return items.filter(item => item.confidence_score >= minConfidence);
  },

  // 按状态筛选项目
  filterByStatus: (
    items: (PendingAward | PendingClassification | PendingRule)[],
    status: string
  ) => {
    return items.filter(item => item.status === status);
  },

  // 获取置信度统计
  getConfidenceStats: (items: (PendingAward | PendingClassification | PendingRule)[]) => {
    if (items.length === 0) {
      return { min: 0, max: 0, average: 0, median: 0 };
    }

    const scores = items.map(item => item.confidence_score).sort((a, b) => a - b);
    const sum = scores.reduce((acc, score) => acc + score, 0);
    const average = sum / scores.length;
    const median = scores.length % 2 === 0
      ? (scores[scores.length / 2 - 1] + scores[scores.length / 2]) / 2
      : scores[Math.floor(scores.length / 2)];

    return {
      min: scores[0],
      max: scores[scores.length - 1],
      average: Math.round(average * 100) / 100,
      median: Math.round(median * 100) / 100
    };
  }
};

export default parsingPreviewApi;