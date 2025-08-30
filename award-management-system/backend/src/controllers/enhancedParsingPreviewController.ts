// 增强版PDF解析预览控制器
// 处理增强版解析预览相关的HTTP请求

import { Request, Response } from 'express';
import { enhancedParsingPreviewService, EnhancedBatchOperation } from '../services/enhancedParsingPreviewService';
import { logger } from '../utils/logger';
import { PDFParsingError } from '../utils/errorHandlers';

export class EnhancedParsingPreviewController {
  /**
   * 获取或创建增强版解析会话
   */
  async getOrCreateParsingSession(req: Request, res: Response): Promise<void> {
    try {
      const { documentId } = req.params;
      
      if (!documentId || isNaN(parseInt(documentId))) {
        res.status(400).json({
          success: false,
          error: 'Valid document ID is required'
        });
        return;
      }

      const sessionToken = await enhancedParsingPreviewService.getOrCreateParsingSession(parseInt(documentId));
      
      res.status(201).json({
        success: true,
        data: {
          sessionToken,
          message: 'Enhanced parsing session ready'
        }
      });
    } catch (error) {
      logger.error('获取或创建增强版解析会话失败:', error);
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get or create enhanced parsing session'
      });
    }
  }

  /**
   * 创建增强版解析预览会话
   * POST /api/enhanced-parsing-preview/sessions
   */
  async createSession(req: Request, res: Response): Promise<void> {
    try {
      const { documentId, parsingResult } = req.body;
      
      if (!documentId || !parsingResult) {
        res.status(400).json({
          success: false,
          error: 'Document ID and parsing result are required'
        });
        return;
      }
      
      const result = await enhancedParsingPreviewService.createParsingSession(parsingResult, documentId);
      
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
      
      logger.info(`Getting session for token: ${sessionToken}`);
      
      if (!sessionToken) {
        res.status(400).json({
          success: false,
          error: 'Session token is required'
        });
        return;
      }
      
      const result = await enhancedParsingPreviewService.getParsingSession(sessionToken);
      
      logger.info(`Session found successfully for token: ${sessionToken}`);
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      logger.error(`Failed to get enhanced parsing session for token ${req.params.sessionToken}:`, error);
      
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
      
      if (!['award', 'classification'].includes(itemType)) {
        res.status(400).json({
          success: false,
          error: 'Invalid item type. Must be award or classification'
        });
        return;
      }
      
      await enhancedParsingPreviewService.updatePendingItem(
        sessionToken,
        itemType as 'award' | 'classification',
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
      
      if (!['award', 'classification'].includes(operation.itemType)) {
        res.status(400).json({
          success: false,
          error: 'Invalid item type. Must be award or classification'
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
      
      // TODO: 实现 cancelParsingSession 方法
      res.status(501).json({
        success: false,
        error: 'Cancel session functionality not yet implemented'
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
      
      if (!result) {
        res.status(404).json({
          success: false,
          error: 'No parsing session found for this document'
        });
        return;
      }
      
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
          awards: session.award ? 1 : 0,
          classifications: session.classifications.length
        },
        byStatus: {
          pending: {
            awards: session.award && session.award.status === 'pending' ? 1 : 0,
            classifications: session.classifications.filter(c => c.status === 'pending').length
          },
          confirmed: {
            awards: session.award && session.award.status === 'confirmed' ? 1 : 0,
            classifications: session.classifications.filter(c => c.status === 'confirmed').length
          },
          rejected: {
            awards: session.award && session.award.status === 'rejected' ? 1 : 0,
            classifications: session.classifications.filter(c => c.status === 'rejected').length
          },
          edited: {
            awards: session.award && session.award.status === 'edited' ? 1 : 0,
            classifications: session.classifications.filter(c => c.status === 'edited').length
          }
        },
        confidence: {
          average: {
            awards: session.award ? session.award.confidenceScore : 0,
            classifications: session.classifications.length > 0 ? session.classifications.reduce((sum, c) => sum + c.confidenceScore, 0) / session.classifications.length : 0
          },
          lowConfidence: {
            awards: session.award && session.award.confidenceScore < 0.7 ? 1 : 0,
            classifications: session.classifications.filter(c => c.confidenceScore < 0.7).length
          }
        },
        // 增强版特有的层次化统计
        hierarchy: {
          awards: {
            withHighConfidence: session.award && session.award.confidenceScore >= 0.8 ? 1 : 0,
            totalAwards: session.award ? 1 : 0
          },
          classifications: {
            withHighConfidence: session.classifications.filter(c => c.confidenceScore >= 0.8).length,
            totalClassifications: session.classifications.length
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