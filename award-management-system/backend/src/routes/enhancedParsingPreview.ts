// 增强版PDF解析预览路由
// 定义增强版解析预览相关的API端点

import { Router } from 'express';
import { enhancedParsingPreviewController } from '../controllers/enhancedParsingPreviewController';

const router = Router();

// 创建增强版解析预览会话
router.post('/sessions', enhancedParsingPreviewController.createSession.bind(enhancedParsingPreviewController));

// 基于现有文档创建增强版解析会话
router.post('/sessions/from-document/:documentId', enhancedParsingPreviewController.createSessionFromDocument.bind(enhancedParsingPreviewController));

// 获取增强版解析会话详情
router.get('/sessions/:sessionToken', enhancedParsingPreviewController.getSession.bind(enhancedParsingPreviewController));

// 获取增强版会话统计信息
router.get('/sessions/:sessionToken/stats', enhancedParsingPreviewController.getSessionStats.bind(enhancedParsingPreviewController));

// 更新增强版待确认项目
router.put('/sessions/:sessionToken/items/:itemType/:itemId', enhancedParsingPreviewController.updateItem.bind(enhancedParsingPreviewController));

// 增强版批量操作
router.post('/sessions/:sessionToken/batch', enhancedParsingPreviewController.batchOperation.bind(enhancedParsingPreviewController));

// 确认增强版解析会话
router.post('/sessions/:sessionToken/confirm', enhancedParsingPreviewController.confirmSession.bind(enhancedParsingPreviewController));

// 取消增强版解析会话
router.post('/sessions/:sessionToken/cancel', enhancedParsingPreviewController.cancelSession.bind(enhancedParsingPreviewController));

// 根据文档ID获取增强版解析会话
router.get('/documents/:documentId/session', enhancedParsingPreviewController.getSessionByDocument.bind(enhancedParsingPreviewController));

export default router;