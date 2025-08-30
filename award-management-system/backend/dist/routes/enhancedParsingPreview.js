"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const enhancedParsingPreviewController_1 = require("../controllers/enhancedParsingPreviewController");
const router = (0, express_1.Router)();
router.post('/sessions', enhancedParsingPreviewController_1.enhancedParsingPreviewController.createSession.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
router.post('/sessions/from-document/:documentId', enhancedParsingPreviewController_1.enhancedParsingPreviewController.createSessionFromDocument.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
router.get('/sessions/:sessionToken', enhancedParsingPreviewController_1.enhancedParsingPreviewController.getSession.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
router.get('/sessions/:sessionToken/stats', enhancedParsingPreviewController_1.enhancedParsingPreviewController.getSessionStats.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
router.put('/sessions/:sessionToken/items/:itemType/:itemId', enhancedParsingPreviewController_1.enhancedParsingPreviewController.updateItem.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
router.post('/sessions/:sessionToken/batch', enhancedParsingPreviewController_1.enhancedParsingPreviewController.batchOperation.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
router.post('/sessions/:sessionToken/confirm', enhancedParsingPreviewController_1.enhancedParsingPreviewController.confirmSession.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
router.post('/sessions/:sessionToken/cancel', enhancedParsingPreviewController_1.enhancedParsingPreviewController.cancelSession.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
router.get('/documents/:documentId/session', enhancedParsingPreviewController_1.enhancedParsingPreviewController.getSessionByDocument.bind(enhancedParsingPreviewController_1.enhancedParsingPreviewController));
exports.default = router;
//# sourceMappingURL=enhancedParsingPreview.js.map