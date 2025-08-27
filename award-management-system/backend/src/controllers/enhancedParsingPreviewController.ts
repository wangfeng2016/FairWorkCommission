// 增强版PDF解析预览控制器
// 处理增强版解析预览相关的HTTP请求

import { Request, Response } from 'express';
import { enhancedParsingPreviewService, EnhancedBatchOperation } from '../services/enhancedParsingPreviewService';
import { logger } from '../utils/logger';
import { PDFParsingError } from '../utils/errorHandlers';

export class EnhancedParsingPreviewController {
  /**
   * 基于现有文档创建增强版解析会话
   */
  async createSessionFromDocument(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.params;
      
      if (!documentId || isNaN(parseInt(documentId))) {
        res.status(400).json({
          success: false,
          error: 'Valid document ID is required'
        });
        return;
      }

      const sessionToken = await enhancedParsingPreviewService.createSessionFromDocument(parseInt(documentId));
      
      res.status(201).json({
        success: true,
        data: {
          sessionToken,
          message: 'Enhanced parsing session created successfully'
        }
      });
    } catch (error) {
      logger.error('创建增强版解析会话失败:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create enhanced parsing session'
      });
    }
  }

  /**
   * 创建增强版解析预览会话
   * POST /api/enhanced-parsing-preview/sessions
   */
  async createSession(req: Request, res: Response): Promise<void> {
    try {
      const { documentId, filePath } = req.body;
      
      if (!documentId || !filePath) {
        res.status(400).json({
          success: false,
          error: 'Document ID and file path are required'
        });
        return;
      }
      
      const result = await enhancedParsingPreviewService.createParsingSession(documentId, filePath);
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      logger.error('Failed to create enhanced parsing session:', error);
      
      if (error instanceof PDFParsingError) {
        res.status(400).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  }
  
  /**
   * 获取增强版解析会话详情
   * GET /api/enhanced-parsing-preview/sessions/:sessionToken
   */
  async getSession(req: Request, res: Response): Promise<void> {
    try {
      const { sessionToken } = req.params;
      
      if (!sessionToken) {
        res.status(400).json({
          success: false,
          error: 'Session token is required'
        });
        return;
      }
      
      const result = await enhancedParsingPreviewService.getParsingSession(sessionToken);
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      logger.error('Failed to get enhanced parsing session:', error);
      
      if (error instanceof PDFParsingError) {
        res.status(404).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  }
  
  /**
   * 更新待确认项目
   * PUT /api/enhanced-parsing-preview/sessions/:sessionToken/items/:itemType/:itemId
   */
  async updateItem(req: Request, res: Response): Promise<void> {
    try {
      const { sessionToken, itemType, itemId } = req.params;
      const updates = req.body;
      
      if (!sessionToken || !itemType || !itemId) {
        res.status(400).json({
          success: false,
          error: 'Session token, item type, and item ID are required'
        });
        return;
      }
      
      if (!['award', 'classification', 'rule'].includes(itemType)) {
        res.status(400).json({
          success: false,
          error: 'Invalid item type. Must be award, classification, or rule'
        });
        return;
      }
      
      await enhancedParsingPreviewService.updatePendingItem(
        sessionToken,
        itemType as 'award' | 'classification' | 'rule',
        parseInt(itemId),
        updates
      );
      
      res.json({
        success: true,
        message: 'Item updated successfully'
      });
      
    } catch (error) {
      logger.error('Failed to update enhanced parsing item:', error);
      
      if (error instanceof PDFParsingError) {
        res.status(400).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  }
  
  /**
   * 批量操作
   * POST /api/enhanced-parsing-preview/sessions/:sessionToken/batch
   */
  async batchOperation(req: Request, res: Response): Promise<void> {
    try {
      const { sessionToken } = req.params;
      const operation: EnhancedBatchOperation = req.body;
      
      if (!sessionToken) {
        res.status(400).json({
          success: false,
          error: 'Session token is required'
        });
        return;
      }
      
      // 验证操作参数
      if (!operation.action || !operation.itemType) {
        res.status(400).json({
          success: false,
          error: 'Action and item type are required'
        });
        return;
      }
      
      if (!['confirm', 'reject', 'delete'].includes(operation.action)) {
        res.status(400).json({
          success: false,
          error: 'Invalid action. Must be confirm, reject, or delete'
        });
        return;
      }
      
      if (!['award', 'classification', 'rule'].includes(operation.itemType)) {
        res.status(400).json({
          success: false,
          error: 'Invalid item type. Must be award, classification, or rule'
        });
        return;
      }
      
      await enhancedParsingPreviewService.batchOperation(sessionToken, operation);
      
      res.json({
        success: true,
        message: 'Batch operation completed successfully'
      });
      
    } catch (error) {
      logger.error('Failed to perform enhanced batch operation:', error);
      
      if (error instanceof PDFParsingError) {
        res.status(400).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  }
  
  /**
   * 确认解析会话
   * POST /api/enhanced-parsing-preview/sessions/:sessionToken/confirm
   */
  async confirmSession(req: Request, res: Response): Promise<void> {
    try {
      const { sessionToken } = req.params;
      
      if (!sessionToken) {
        res.status(400).json({
          success: false,
          error: 'Session token is required'
        });
        return;
      }
      
      const result = await enhancedParsingPreviewService.confirmParsingSession(sessionToken);
      
      res.json({
        success: true,
        data: result,
        message: 'Enhanced parsing session confirmed successfully'
      });
      
    } catch (error) {
      logger.error('Failed to confirm enhanced parsing session:', error);
      
      if (error instanceof PDFParsingError) {
        res.status(400).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  }
  
  /**
   * 取消解析会话
   * POST /api/enhanced-parsing-preview/sessions/:sessionToken/cancel
   */
  async cancelSession(req: Request, res: Response): Promise<void> {
    try {
      const { sessionToken } = req.params;
      
      if (!sessionToken) {
        res.status(400).json({
          success: false,
          error: 'Session token is required'
        });
        return;
      }
      
      const result = await enhancedParsingPreviewService.cancelParsingSession(sessionToken);
      
      res.json({
        success: true,
        data: result,
        message: 'Enhanced parsing session cancelled successfully'
      });
      
    } catch (error) {
      logger.error('Failed to cancel enhanced parsing session:', error);
      
      if (error instanceof PDFParsingError) {
        res.status(400).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  }
  
  /**
   * 根据文档ID获取解析会话
   * GET /api/enhanced-parsing-preview/documents/:documentId/session
   */
  async getSessionByDocument(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.params;
      
      if (!documentId || isNaN(parseInt(documentId))) {
        res.status(400).json({
          success: false,
          error: 'Valid document ID is required'
        });
        return;
      }
      
      const result = await enhancedParsingPreviewService.getSessionByDocumentId(parseInt(documentId));
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      logger.error('Failed to get enhanced parsing session by document ID:', error);
      
      if (error instanceof PDFParsingError) {
        res.status(404).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  }
  
  /**
   * 获取会话统计信息
   * GET /api/enhanced-parsing-preview/sessions/:sessionToken/stats
   */
  async getSessionStats(req: Request, res: Response): Promise<void> {
    try {
      const { sessionToken } = req.params;
      
      if (!sessionToken) {
        res.status(400).json({
          success: false,
          error: 'Session token is required'
        });
        return;
      }
      
      const session = await enhancedParsingPreviewService.getParsingSession(sessionToken);
      
      // 计算增强版统计信息（支持层次化结构）
      const stats = {
        total: {
          awards: session.awards.length,
          classifications: session.classifications.length,
          rules: session.rules.length
        },
        byStatus: {
          pending: {
            awards: session.awards.filter(a => a.status === 'pending').length,
            classifications: session.classifications.filter(c => c.status === 'pending').length,
            rules: session.rules.filter(r => r.status === 'pending').length
          },
          confirmed: {
            awards: session.awards.filter(a => a.status === 'confirmed').length,
            classifications: session.classifications.filter(c => c.status === 'confirmed').length,
            rules: session.rules.filter(r => r.status === 'confirmed').length
          },
          rejected: {
            awards: session.awards.filter(a => a.status === 'rejected').length,
            classifications: session.classifications.filter(c => c.status === 'rejected').length,
            rules: session.rules.filter(r => r.status === 'rejected').length
          },
          edited: {
            awards: session.awards.filter(a => a.status === 'edited').length,
            classifications: session.classifications.filter(c => c.status === 'edited').length,
            rules: session.rules.filter(r => r.status === 'edited').length
          }
        },
        confidence: {
          average: {
            awards: session.awards.length > 0 ? session.awards.reduce((sum, a) => sum + a.confidenceScore, 0) / session.awards.length : 0,
            classifications: session.classifications.length > 0 ? session.classifications.reduce((sum, c) => sum + c.confidenceScore, 0) / session.classifications.length : 0,
            rules: session.rules.length > 0 ? session.rules.reduce((sum, r) => sum + r.confidenceScore, 0) / session.rules.length : 0
          },
          lowConfidence: {
            awards: session.awards.filter(a => a.confidenceScore < 0.7).length,
            classifications: session.classifications.filter(c => c.confidenceScore < 0.7).length,
            rules: session.rules.filter(r => r.confidenceScore < 0.7).length
          }
        },
        // 增强版特有的层次化统计
        hierarchy: {
          awards: {
            withSubAwards: session.awards.filter(a => a.subAwards && a.subAwards.length > 0).length,
            totalSubAwards: session.awards.reduce((sum, a) => sum + (a.subAwards?.length || 0), 0)
          },
          classifications: {
            withSubClassifications: session.classifications.filter(c => c.subClassifications && c.subClassifications.length > 0).length,
            totalSubClassifications: session.classifications.reduce((sum, c) => sum + (c.subClassifications?.length || 0), 0)
          },
          rules: {
            withSubRules: session.rules.filter(r => r.subRules && r.subRules.length > 0).length,
            totalSubRules: session.rules.reduce((sum, r) => sum + (r.subRules?.length || 0), 0)
          }
        },
        metadata: session.session.parsingMetadata
      };
      
      res.json({
        success: true,
        data: stats
      });
      
    } catch (error) {
      logger.error('Failed to get enhanced session stats:', error);
      
      if (error instanceof PDFParsingError) {
        res.status(404).json({
          success: false,
          error: error.message
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }
  }
}

export const enhancedParsingPreviewController = new EnhancedParsingPreviewController();