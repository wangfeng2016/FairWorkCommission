// PDF解析预览控制器
// 处理解析预览相关的HTTP请求

import { Request, Response } from 'express';
import { parsingPreviewService, BatchOperation } from '../services/parsingPreviewService';
import { logger } from '../utils/logger';
import { PDFParsingError } from '../utils/errorHandlers';

export class ParsingPreviewController {
  /**
   * 创建解析预览会话
   * POST /api/parsing-preview/sessions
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
      
      const result = await parsingPreviewService.createParsingSession(documentId, filePath);
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      logger.error('Failed to create parsing session:', error);
      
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
   * 获取解析会话详情
   * GET /api/parsing-preview/sessions/:sessionToken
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
      
      const result = await parsingPreviewService.getParsingSession(sessionToken);
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      logger.error('Failed to get parsing session:', error);
      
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
   * PUT /api/parsing-preview/sessions/:sessionToken/items/:itemType/:itemId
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
      
      await parsingPreviewService.updatePendingItem(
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
      logger.error('Failed to update item:', error);
      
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
   * POST /api/parsing-preview/sessions/:sessionToken/batch
   */
  async batchOperation(req: Request, res: Response): Promise<void> {
    try {
      const { sessionToken } = req.params;
      const operation: BatchOperation = req.body;
      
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
      
      await parsingPreviewService.batchOperation(sessionToken, operation);
      
      res.json({
        success: true,
        message: 'Batch operation completed successfully'
      });
      
    } catch (error) {
      logger.error('Failed to perform batch operation:', error);
      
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
   * POST /api/parsing-preview/sessions/:sessionToken/confirm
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
      
      const result = await parsingPreviewService.confirmParsingSession(sessionToken);
      
      res.json({
        success: true,
        data: result,
        message: 'Parsing session confirmed successfully'
      });
      
    } catch (error) {
      logger.error('Failed to confirm parsing session:', error);
      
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
   * POST /api/parsing-preview/sessions/:sessionToken/cancel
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
      
      const result = await parsingPreviewService.cancelParsingSession(sessionToken);
      
      res.json({
        success: true,
        data: result,
        message: 'Parsing session cancelled successfully'
      });
      
    } catch (error) {
      logger.error('Failed to cancel parsing session:', error);
      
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
   * GET /api/parsing-preview/documents/:documentId/session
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
      
      const result = await parsingPreviewService.getSessionByDocumentId(parseInt(documentId));
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      logger.error('Failed to get parsing session by document ID:', error);
      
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
   * GET /api/parsing-preview/sessions/:sessionToken/stats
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
      
      const session = await parsingPreviewService.getParsingSession(sessionToken);
      
      // 计算统计信息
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
        metadata: session.session.parsingMetadata
      };
      
      res.json({
        success: true,
        data: stats
      });
      
    } catch (error) {
      logger.error('Failed to get session stats:', error);
      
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

export const parsingPreviewController = new ParsingPreviewController();