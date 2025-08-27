// PDF解析预览路由
// 定义解析预览相关的API端点

import { Router } from 'express';
import { parsingPreviewController } from '../controllers/parsingPreviewController';

const router = Router();

// 创建解析预览会话
router.post('/sessions', parsingPreviewController.createSession.bind(parsingPreviewController));

// 获取解析会话详情
router.get('/sessions/:sessionToken', parsingPreviewController.getSession.bind(parsingPreviewController));

// 获取会话统计信息
router.get('/sessions/:sessionToken/stats', parsingPreviewController.getSessionStats.bind(parsingPreviewController));

// 更新待确认项目
router.put('/sessions/:sessionToken/items/:itemType/:itemId', parsingPreviewController.updateItem.bind(parsingPreviewController));

// 批量操作
router.post('/sessions/:sessionToken/batch', parsingPreviewController.batchOperation.bind(parsingPreviewController));

// 确认解析会话
router.post('/sessions/:sessionToken/confirm', parsingPreviewController.confirmSession.bind(parsingPreviewController));

// 取消解析会话
router.post('/sessions/:sessionToken/cancel', parsingPreviewController.cancelSession.bind(parsingPreviewController));

// 根据文档ID获取解析会话
router.get('/documents/:documentId/session', parsingPreviewController.getSessionByDocument.bind(parsingPreviewController));

export default router;