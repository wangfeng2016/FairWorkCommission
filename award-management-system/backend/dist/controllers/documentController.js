"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const database_1 = require("../utils/database");
const logger_1 = require("../utils/logger");
const errorHandlers_1 = require("../utils/errorHandlers");
const validation_1 = require("../utils/validation");
const router = (0, express_1.Router)();
const config = (0, validation_1.getConfig)();
const uploadsDir = path_1.default.resolve(config.upload.dir);
if (!fs_1.default.existsSync(uploadsDir)) {
    fs_1.default.mkdirSync(uploadsDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path_1.default.extname(file.originalname);
        const baseName = path_1.default.basename(file.originalname, extension);
        cb(null, `${baseName}-${uniqueSuffix}${extension}`);
    }
});
const upload = (0, multer_1.default)({
    storage,
    limits: {
        fileSize: config.upload.maxFileSize,
        files: 1
    },
    fileFilter: (req, file, cb) => {
        try {
            (0, validation_1.validateFileUpload)(file);
            cb(null, true);
        }
        catch (error) {
            cb(new errorHandlers_1.FileUploadError(error instanceof Error ? error.message : 'File validation failed'));
        }
    }
});
router.post('/upload', upload.single('document'), (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    if (!req.file) {
        throw new errorHandlers_1.FileUploadError('No file uploaded');
    }
    const { title, description, award_id } = req.body;
    if (!title) {
        fs_1.default.unlinkSync(req.file.path);
        throw new errorHandlers_1.ValidationError('Document title is required');
    }
    try {
        const documentLog = await database_1.db.transaction(async (trx) => {
            if (award_id) {
                const award = await trx('awards')
                    .select('id')
                    .where('id', award_id)
                    .first();
                if (!award) {
                    throw new errorHandlers_1.ValidationError('Award not found');
                }
            }
            const [log] = await trx('document_parsing_log')
                .insert({
                filename: req.file.originalname,
                file_path: req.file.path,
                file_size: req.file.size,
                mime_type: req.file.mimetype,
                title,
                description,
                award_id: award_id || null,
                status: 'uploaded',
                uploaded_at: new Date(),
                created_at: new Date(),
                updated_at: new Date()
            })
                .returning('*');
            return log;
        });
        (0, logger_1.logBusinessEvent)('document_uploaded', {
            documentId: documentLog.id,
            filename: documentLog.filename,
            fileSize: documentLog.file_size,
            awardId: documentLog.award_id
        });
        (0, errorHandlers_1.successResponse)(res, documentLog, 'Document uploaded successfully', 201);
    }
    catch (error) {
        if (fs_1.default.existsSync(req.file.path)) {
            fs_1.default.unlinkSync(req.file.path);
        }
        if (error instanceof errorHandlers_1.ValidationError) {
            throw error;
        }
        logger_1.logger.error('Failed to upload document:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.get('/logs', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const offset = (page - 1) * limit;
    const status = req.query.status;
    const awardId = req.query.award_id;
    const search = req.query.search;
    const sortBy = req.query.sortBy || 'uploaded_at';
    const sortOrder = req.query.sortOrder || 'desc';
    try {
        let query = (0, database_1.db)('document_parsing_log')
            .select('document_parsing_log.*', 'awards.title as award_title', 'awards.code as award_code')
            .leftJoin('awards', 'document_parsing_log.award_id', 'awards.id');
        let countQuery = (0, database_1.db)('document_parsing_log').count('* as total');
        if (status) {
            query = query.where('document_parsing_log.status', status);
            countQuery = countQuery.where('status', status);
        }
        if (awardId) {
            query = query.where('document_parsing_log.award_id', awardId);
            countQuery = countQuery.where('award_id', awardId);
        }
        if (search) {
            const searchPattern = `%${search}%`;
            query = query.where(function () {
                this.where('document_parsing_log.filename', 'ilike', searchPattern)
                    .orWhere('document_parsing_log.title', 'ilike', searchPattern)
                    .orWhere('document_parsing_log.description', 'ilike', searchPattern);
            });
            countQuery = countQuery.where(function () {
                this.where('filename', 'ilike', searchPattern)
                    .orWhere('title', 'ilike', searchPattern)
                    .orWhere('description', 'ilike', searchPattern);
            });
        }
        const validSortFields = ['filename', 'title', 'status', 'uploaded_at', 'parsed_at', 'created_at'];
        if (validSortFields.includes(sortBy)) {
            query = query.orderBy(`document_parsing_log.${sortBy}`, sortOrder === 'asc' ? 'asc' : 'desc');
        }
        const [logs, countResult] = await Promise.all([
            query.limit(limit).offset(offset),
            countQuery.first()
        ]);
        const processedLogs = logs.map(log => {
            if (log.parsing_result && typeof log.parsing_result === 'string') {
                try {
                    log.parsing_result = JSON.parse(log.parsing_result);
                }
                catch (parseError) {
                    logger_1.logger.warn(`Failed to parse parsing_result for document ${log.id}:`, parseError);
                    log.parsing_result = null;
                }
            }
            return log;
        });
        const total = parseInt(countResult?.total || '0');
        (0, logger_1.logBusinessEvent)('document_logs_retrieved', {
            total,
            page,
            limit,
            filters: { status, awardId, search },
            sort: { sortBy, sortOrder }
        });
        (0, errorHandlers_1.paginatedResponse)(res, processedLogs, total, page, limit, 'Document logs retrieved successfully');
    }
    catch (error) {
        logger_1.logger.error('Failed to retrieve document logs:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.get('/logs/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid document log ID');
    }
    try {
        const log = await (0, database_1.db)('document_parsing_log')
            .select('document_parsing_log.*', 'awards.title as award_title', 'awards.code as award_code')
            .leftJoin('awards', 'document_parsing_log.award_id', 'awards.id')
            .where('document_parsing_log.id', id)
            .first();
        if (!log) {
            throw new errorHandlers_1.NotFoundError('Document log');
        }
        if (log.parsing_result && typeof log.parsing_result === 'string') {
            try {
                log.parsing_result = JSON.parse(log.parsing_result);
            }
            catch (parseError) {
                logger_1.logger.warn(`Failed to parse parsing_result for document ${id}:`, parseError);
                log.parsing_result = null;
            }
        }
        (0, logger_1.logBusinessEvent)('document_log_retrieved', { documentId: id });
        (0, errorHandlers_1.successResponse)(res, log, 'Document log retrieved successfully');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError) {
            throw error;
        }
        logger_1.logger.error(`Failed to retrieve document log ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.post('/parse/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid document log ID');
    }
    try {
        const result = await database_1.db.transaction(async (trx) => {
            const log = await trx('document_parsing_log')
                .select('*')
                .where('id', id)
                .first();
            if (!log) {
                throw new errorHandlers_1.NotFoundError('Document log');
            }
            if (log.status !== 'uploaded') {
                throw new errorHandlers_1.ValidationError('Document has already been processed or is in progress');
            }
            if (!fs_1.default.existsSync(log.file_path)) {
                throw new errorHandlers_1.PDFParsingError('Document file not found');
            }
            await trx('document_parsing_log')
                .where('id', id)
                .update({
                status: 'parsing',
                parsing_started_at: new Date(),
                updated_at: new Date()
            });
            return log;
        });
        setTimeout(async () => {
            try {
                await performActualPDFParsing(parseInt(id), result.file_path);
            }
            catch (error) {
                logger_1.logger.error(`Failed to parse document ${id}:`, error);
                const { enhancedPdfParsingService } = await Promise.resolve().then(() => __importStar(require('../services/enhancedPdfParsingService')));
                await enhancedPdfParsingService.handleParsingFailure(parseInt(id), error instanceof Error ? error : new Error('Unknown parsing error'));
            }
        }, 1000);
        (0, logger_1.logBusinessEvent)('document_parsing_started', {
            documentId: id,
            filename: result.filename
        });
        (0, errorHandlers_1.successResponse)(res, { id, status: 'parsing' }, 'Document parsing started');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError || error instanceof errorHandlers_1.ValidationError || error instanceof errorHandlers_1.PDFParsingError) {
            throw error;
        }
        logger_1.logger.error(`Failed to start parsing document ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
async function performActualPDFParsing(documentId, filePath) {
    const { enhancedPdfParsingService } = await Promise.resolve().then(() => __importStar(require('../services/enhancedPdfParsingService')));
    const { enhancedParsingPreviewService } = await Promise.resolve().then(() => __importStar(require('../services/enhancedParsingPreviewService')));
    try {
        const parsingResult = await enhancedPdfParsingService.parsePDFDocument(filePath, documentId);
        const sessionToken = await enhancedParsingPreviewService.createParsingSession(parsingResult);
        await (0, database_1.db)('document_parsing_log')
            .where('id', documentId)
            .update({
            status: 'completed',
            parsing_result: JSON.stringify({
                sessionToken,
                hasReviewableSession: true,
                confidence_score: parsingResult.confidence_score,
                awards_found: parsingResult.award ? 1 : 0,
                classifications_found: parsingResult.award?.classifications?.length || 0,
                pay_components_found: (parsingResult.award?.globalPayComponents?.length || 0) +
                    (parsingResult.award?.classifications?.reduce((sum, c) => sum + (c.payComponents?.length || 0), 0) || 0),
                tables_found: parsingResult.tables?.length || 0
            }),
            parsed_at: new Date(),
            updated_at: new Date()
        });
        (0, logger_1.logBusinessEvent)('document_parsing_completed', {
            documentId,
            sessionToken,
            result: {
                awards: parsingResult.award ? 1 : 0,
                payComponents: (parsingResult.award?.globalPayComponents?.length || 0) +
                    (parsingResult.award?.classifications?.reduce((sum, c) => sum + (c.payComponents?.length || 0), 0) || 0),
                classifications: parsingResult.award?.classifications?.length || 0,
                tables: parsingResult.tables?.length || 0,
                confidenceScore: parsingResult.confidence_score
            }
        });
    }
    catch (error) {
        logger_1.logger.error(`Enhanced PDF parsing failed for document ${documentId}:`, error);
        await enhancedPdfParsingService.handleParsingFailure(documentId, error instanceof Error ? error : new Error('Unknown parsing error'));
    }
}
router.delete('/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid document log ID');
    }
    try {
        const result = await database_1.db.transaction(async (trx) => {
            const log = await trx('document_parsing_log')
                .select('*')
                .where('id', id)
                .first();
            if (!log) {
                throw new errorHandlers_1.NotFoundError('Document log');
            }
            if (fs_1.default.existsSync(log.file_path)) {
                fs_1.default.unlinkSync(log.file_path);
            }
            await trx('document_parsing_log').where('id', id).del();
            return log;
        });
        (0, logger_1.logBusinessEvent)('document_deleted', {
            documentId: id,
            filename: result.filename
        });
        (0, errorHandlers_1.successResponse)(res, null, 'Document deleted successfully');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError) {
            throw error;
        }
        logger_1.logger.error(`Failed to delete document ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.get('/stats/overview', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    try {
        const [totalCount, statusCounts, recentCount] = await Promise.all([
            (0, database_1.db)('document_parsing_log').count('* as count').first(),
            (0, database_1.db)('document_parsing_log')
                .select('status')
                .count('* as count')
                .groupBy('status'),
            (0, database_1.db)('document_parsing_log')
                .where('uploaded_at', '>=', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
                .count('* as count')
                .first()
        ]);
        const stats = {
            total: parseInt(totalCount?.count || '0'),
            byStatus: statusCounts.reduce((acc, item) => {
                acc[item.status] = parseInt(item.count);
                return acc;
            }, {}),
            recentlyUploaded: parseInt(recentCount?.count || '0')
        };
        (0, errorHandlers_1.successResponse)(res, stats, 'Document statistics retrieved successfully');
    }
    catch (error) {
        logger_1.logger.error('Failed to retrieve document statistics:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
exports.default = router;
//# sourceMappingURL=documentController.js.map