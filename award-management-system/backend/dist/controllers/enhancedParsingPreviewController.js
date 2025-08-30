"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.enhancedParsingPreviewController = exports.EnhancedParsingPreviewController = void 0;
const enhancedParsingPreviewService_1 = require("../services/enhancedParsingPreviewService");
const logger_1 = require("../utils/logger");
const errorHandlers_1 = require("../utils/errorHandlers");
class EnhancedParsingPreviewController {
    async createSessionFromDocument(req, res) {
        try {
            const { documentId } = req.params;
            if (!documentId || isNaN(parseInt(documentId))) {
                res.status(400).json({
                    success: false,
                    error: 'Valid document ID is required'
                });
                return;
            }
            const sessionToken = await enhancedParsingPreviewService_1.enhancedParsingPreviewService.createSessionFromDocument(parseInt(documentId));
            res.status(201).json({
                success: true,
                data: {
                    sessionToken,
                    message: 'Enhanced parsing session created successfully'
                }
            });
        }
        catch (error) {
            logger_1.logger.error('创建增强版解析会话失败:', error);
            res.status(500).json({
                success: false,
                error: error instanceof Error ? error.message : 'Failed to create enhanced parsing session'
            });
        }
    }
    async createSession(req, res) {
        try {
            const { documentId, filePath } = req.body;
            if (!documentId || !filePath) {
                res.status(400).json({
                    success: false,
                    error: 'Document ID and file path are required'
                });
                return;
            }
            const result = await enhancedParsingPreviewService_1.enhancedParsingPreviewService.createParsingSession(documentId, filePath);
            res.json({
                success: true,
                data: result
            });
        }
        catch (error) {
            logger_1.logger.error('Failed to create enhanced parsing session:', error);
            if (error instanceof errorHandlers_1.PDFParsingError) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error'
                });
            }
        }
    }
    async getSession(req, res) {
        try {
            const { sessionToken } = req.params;
            logger_1.logger.info(`Getting session for token: ${sessionToken}`);
            if (!sessionToken) {
                res.status(400).json({
                    success: false,
                    error: 'Session token is required'
                });
                return;
            }
            const result = await enhancedParsingPreviewService_1.enhancedParsingPreviewService.getParsingSession(sessionToken);
            logger_1.logger.info(`Session found successfully for token: ${sessionToken}`);
            res.json({
                success: true,
                data: result
            });
        }
        catch (error) {
            logger_1.logger.error(`Failed to get enhanced parsing session for token ${req.params.sessionToken}:`, error);
            if (error instanceof errorHandlers_1.PDFParsingError) {
                res.status(404).json({
                    success: false,
                    error: error.message
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error'
                });
            }
        }
    }
    async updateItem(req, res) {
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
                return res.status(400).json({
                    success: false,
                    error: 'Invalid item type. Must be award or classification'
                });
                return;
            }
            await enhancedParsingPreviewService_1.enhancedParsingPreviewService.updatePendingItem(sessionToken, itemType, parseInt(itemId), updates);
            res.json({
                success: true,
                message: 'Item updated successfully'
            });
        }
        catch (error) {
            logger_1.logger.error('Failed to update enhanced parsing item:', error);
            if (error instanceof errorHandlers_1.PDFParsingError) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error'
                });
            }
        }
    }
    async batchOperation(req, res) {
        try {
            const { sessionToken } = req.params;
            const operation = req.body;
            if (!sessionToken) {
                res.status(400).json({
                    success: false,
                    error: 'Session token is required'
                });
                return;
            }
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
                return res.status(400).json({
                    success: false,
                    error: 'Invalid item type. Must be award or classification'
                });
                return;
            }
            await enhancedParsingPreviewService_1.enhancedParsingPreviewService.batchOperation(sessionToken, operation);
            res.json({
                success: true,
                message: 'Batch operation completed successfully'
            });
        }
        catch (error) {
            logger_1.logger.error('Failed to perform enhanced batch operation:', error);
            if (error instanceof errorHandlers_1.PDFParsingError) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error'
                });
            }
        }
    }
    async confirmSession(req, res) {
        try {
            const { sessionToken } = req.params;
            if (!sessionToken) {
                res.status(400).json({
                    success: false,
                    error: 'Session token is required'
                });
                return;
            }
            const result = await enhancedParsingPreviewService_1.enhancedParsingPreviewService.confirmParsingSession(sessionToken);
            res.json({
                success: true,
                data: result,
                message: 'Enhanced parsing session confirmed successfully'
            });
        }
        catch (error) {
            logger_1.logger.error('Failed to confirm enhanced parsing session:', error);
            if (error instanceof errorHandlers_1.PDFParsingError) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error'
                });
            }
        }
    }
    async cancelSession(req, res) {
        try {
            const { sessionToken } = req.params;
            if (!sessionToken) {
                res.status(400).json({
                    success: false,
                    error: 'Session token is required'
                });
                return;
            }
            const result = await enhancedParsingPreviewService_1.enhancedParsingPreviewService.cancelParsingSession(sessionToken);
            res.json({
                success: true,
                data: result,
                message: 'Enhanced parsing session cancelled successfully'
            });
        }
        catch (error) {
            logger_1.logger.error('Failed to cancel enhanced parsing session:', error);
            if (error instanceof errorHandlers_1.PDFParsingError) {
                res.status(400).json({
                    success: false,
                    error: error.message
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error'
                });
            }
        }
    }
    async getSessionByDocument(req, res) {
        try {
            const { documentId } = req.params;
            if (!documentId || isNaN(parseInt(documentId))) {
                res.status(400).json({
                    success: false,
                    error: 'Valid document ID is required'
                });
                return;
            }
            const result = await enhancedParsingPreviewService_1.enhancedParsingPreviewService.getSessionByDocumentId(parseInt(documentId));
            res.json({
                success: true,
                data: result
            });
        }
        catch (error) {
            logger_1.logger.error('Failed to get enhanced parsing session by document ID:', error);
            if (error instanceof errorHandlers_1.PDFParsingError) {
                res.status(404).json({
                    success: false,
                    error: error.message
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error'
                });
            }
        }
    }
    async getSessionStats(req, res) {
        try {
            const { sessionToken } = req.params;
            if (!sessionToken) {
                res.status(400).json({
                    success: false,
                    error: 'Session token is required'
                });
                return;
            }
            const session = await enhancedParsingPreviewService_1.enhancedParsingPreviewService.getParsingSession(sessionToken);
            const stats = {
                total: {
                    awards: session.awards.length,
                    classifications: session.classifications.length
                },
                byStatus: {
                    pending: {
                        awards: session.awards.filter(a => a.status === 'pending').length,
                        classifications: session.classifications.filter(c => c.status === 'pending').length
                    },
                    confirmed: {
                        awards: session.awards.filter(a => a.status === 'confirmed').length,
                        classifications: session.classifications.filter(c => c.status === 'confirmed').length
                    },
                    rejected: {
                        awards: session.awards.filter(a => a.status === 'rejected').length,
                        classifications: session.classifications.filter(c => c.status === 'rejected').length
                    },
                    edited: {
                        awards: session.awards.filter(a => a.status === 'edited').length,
                        classifications: session.classifications.filter(c => c.status === 'edited').length
                    }
                },
                confidence: {
                    average: {
                        awards: session.awards.length > 0 ? session.awards.reduce((sum, a) => sum + a.confidenceScore, 0) / session.awards.length : 0,
                        classifications: session.classifications.length > 0 ? session.classifications.reduce((sum, c) => sum + c.confidenceScore, 0) / session.classifications.length : 0
                    },
                    lowConfidence: {
                        awards: session.awards.filter(a => a.confidenceScore < 0.7).length,
                        classifications: session.classifications.filter(c => c.confidenceScore < 0.7).length
                    }
                },
                hierarchy: {
                    awards: {
                        withSubAwards: session.awards.filter(a => a.subAwards && a.subAwards.length > 0).length,
                        totalSubAwards: session.awards.reduce((sum, a) => sum + (a.subAwards?.length || 0), 0)
                    },
                    classifications: {
                        withSubClassifications: session.classifications.filter(c => c.subClassifications && c.subClassifications.length > 0).length,
                        totalSubClassifications: session.classifications.reduce((sum, c) => sum + (c.subClassifications?.length || 0), 0)
                    }
                },
                metadata: session.session.parsingMetadata
            };
            res.json({
                success: true,
                data: stats
            });
        }
        catch (error) {
            logger_1.logger.error('Failed to get enhanced session stats:', error);
            if (error instanceof errorHandlers_1.PDFParsingError) {
                res.status(404).json({
                    success: false,
                    error: error.message
                });
            }
            else {
                res.status(500).json({
                    success: false,
                    error: 'Internal server error'
                });
            }
        }
    }
}
exports.EnhancedParsingPreviewController = EnhancedParsingPreviewController;
exports.enhancedParsingPreviewController = new EnhancedParsingPreviewController();
//# sourceMappingURL=enhancedParsingPreviewController.js.map