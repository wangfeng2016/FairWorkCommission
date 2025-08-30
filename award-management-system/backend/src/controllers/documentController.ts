// Document controller
// 遵循Linux之父的设计哲学：简洁的文档处理，明确的上传和解析流程

import { Router, Request, Response } from 'express';
import multer = require('multer');
import * as path from 'path';
import * as fs from 'fs';
import { db } from '../utils/database';
import { logger, logBusinessEvent } from '../utils/logger';
import {
  successResponse,
  paginatedResponse,
  asyncHandler,
  NotFoundError,
  ValidationError,
  FileUploadError,
  PDFParsingError,
  handleDatabaseError
} from '../utils/errorHandlers';
import { validateFileUpload, getConfig } from '../utils/validation';
import { DocumentParsingLog } from '../types';

const router = Router();
const config = getConfig();

// Ensure uploads directory exists
const uploadsDir = path.resolve(config.upload.dir);
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    // Generate unique filename with timestamp
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const extension = path.extname(file.originalname);
    const baseName = path.basename(file.originalname, extension);
    cb(null, `${baseName}-${uniqueSuffix}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: config.upload.maxFileSize,
    files: 1
  },
  fileFilter: (req, file, cb) => {
    try {
      validateFileUpload(file);
      cb(null, true);
    } catch (error) {
      cb(new FileUploadError(error instanceof Error ? error.message : 'File validation failed'));
    }
  }
});

// Upload PDF document
router.post('/upload', upload.single('document'), asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new FileUploadError('No file uploaded');
  }
  
  const { title, description, award_id } = req.body;
  
  if (!title) {
    // Clean up uploaded file
    fs.unlinkSync(req.file.path);
    throw new ValidationError('Document title is required');
  }
  
  try {
    const documentLog = await db.transaction(async (trx) => {
      // Verify award exists if provided
      if (award_id) {
        const award = await trx('awards')
          .select('id')
          .where('id', award_id)
          .first();
        
        if (!award) {
          throw new ValidationError('Award not found');
        }
      }
      
      // Insert document parsing log
      const [log] = await trx('document_parsing_log')
        .insert({
          filename: req.file!.originalname,
          file_path: req.file!.path,
          file_size: req.file!.size,
          mime_type: req.file!.mimetype,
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
    
    logBusinessEvent('document_uploaded', {
      documentId: documentLog.id,
      filename: documentLog.filename,
      fileSize: documentLog.file_size,
      awardId: documentLog.award_id
    });
    
    successResponse(res, documentLog, 'Document uploaded successfully', 201);
  } catch (error) {
    // Clean up uploaded file on error
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    
    if (error instanceof ValidationError) {
      throw error;
    }
    logger.error('Failed to upload document:', error);
    throw handleDatabaseError(error);
  }
}));

// Get all document parsing logs
router.get('/logs', asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query['page'] as string) || 1;
  const limit = Math.min(parseInt(req.query['limit'] as string) || 10, 100);
  const offset = (page - 1) * limit;
  
  const status = req.query['status'] as string;
  const awardId = req.query['award_id'] as string;
  const search = req.query['search'] as string;
  const sortBy = req.query['sortBy'] as string || 'uploaded_at';
  const sortOrder = req.query['sortOrder'] as string || 'desc';
  
  try {
    let query = db('document_parsing_log')
      .select(
        'document_parsing_log.*',
        'awards.title as award_title',
        'awards.code as award_code'
      )
      .leftJoin('awards', 'document_parsing_log.award_id', 'awards.id');
    
    let countQuery = db('document_parsing_log').count('* as total');
    
    // Apply filters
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
      query = query.where(function() {
        this.where('document_parsing_log.filename', 'ilike', searchPattern)
            .orWhere('document_parsing_log.title', 'ilike', searchPattern)
            .orWhere('document_parsing_log.description', 'ilike', searchPattern);
      });
      countQuery = countQuery.where(function() {
        this.where('filename', 'ilike', searchPattern)
            .orWhere('title', 'ilike', searchPattern)
            .orWhere('description', 'ilike', searchPattern);
      });
    }
    
    // Apply sorting
    const validSortFields = ['filename', 'title', 'status', 'uploaded_at', 'parsed_at', 'created_at'];
    if (validSortFields.includes(sortBy)) {
      query = query.orderBy(`document_parsing_log.${sortBy}`, sortOrder === 'asc' ? 'asc' : 'desc');
    }
    
    // Execute queries
    const [logs, countResult] = await Promise.all([
      query.limit(limit).offset(offset),
      countQuery.first()
    ]);
    
    // Parse JSON strings to objects for parsing_result in each log
    const processedLogs = logs.map(log => {
      if (log.parsing_result && typeof log.parsing_result === 'string') {
        try {
          log.parsing_result = JSON.parse(log.parsing_result);
        } catch (parseError) {
          logger.warn(`Failed to parse parsing_result for document ${log.id}:`, parseError);
          log.parsing_result = null;
        }
      }
      return log;
    });
    
    const total = parseInt(String(countResult?.['total'] || '0'));
    
    logBusinessEvent('document_logs_retrieved', {
      total,
      page,
      limit,
      filters: { status, awardId, search },
      sort: { sortBy, sortOrder }
    });
    
    paginatedResponse(res, processedLogs, total, page, limit, 'Document logs retrieved successfully');
  } catch (error) {
    logger.error('Failed to retrieve document logs:', error);
    throw handleDatabaseError(error);
  }
}));

// Get document parsing log by ID
router.get('/logs/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid document log ID');
  }
  
  try {
    const log = await db('document_parsing_log')
      .select(
        'document_parsing_log.*',
        'awards.title as award_title',
        'awards.code as award_code'
      )
      .leftJoin('awards', 'document_parsing_log.award_id', 'awards.id')
      .where('document_parsing_log.id', id)
      .first();
    
    if (!log) {
      throw new NotFoundError('Document log');
    }
    
    // Parse JSON string to object for parsing_result
    if (log.parsing_result && typeof log.parsing_result === 'string') {
      try {
        log.parsing_result = JSON.parse(log.parsing_result);
      } catch (parseError) {
        logger.warn(`Failed to parse parsing_result for document ${id}:`, parseError);
        log.parsing_result = null;
      }
    }
    
    logBusinessEvent('document_log_retrieved', { documentId: id });
    
    successResponse(res, log, 'Document log retrieved successfully');
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(`Failed to retrieve document log ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Parse uploaded document
router.post('/parse/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid document log ID');
  }
  
  try {
    const result = await db.transaction(async (trx) => {
      // Get document log
      const log = await trx('document_parsing_log')
        .select('*')
        .where('id', id)
        .first();
      
      if (!log) {
        throw new NotFoundError('Document log');
      }
      
      if (log.status !== 'uploaded') {
        throw new ValidationError('Document has already been processed or is in progress');
      }
      
      // Check if file exists
      if (!fs.existsSync(log.file_path)) {
        throw new PDFParsingError('Document file not found');
      }
      
      // Update status to parsing
      await trx('document_parsing_log')
        .where('id', id)
        .update({
          status: 'parsing',
          parsing_started_at: new Date(),
          updated_at: new Date()
        });
      
      return log;
    });
    
    // Start actual PDF parsing
    setTimeout(async () => {
      try {
        await performActualPDFParsing(parseInt(id), result.file_path);
      } catch (error) {
        logger.error(`Failed to parse document ${id}:`, error);
        const { enhancedPdfParsingService } = await import('../services/enhancedPdfParsingService');
        await enhancedPdfParsingService.handleParsingFailure(parseInt(id), error instanceof Error ? error : new Error('Unknown parsing error'));
      }
    }, 1000);
    
    logBusinessEvent('document_parsing_started', {
      documentId: id,
      filename: result.filename
    });
    
    successResponse(res, { id, status: 'parsing' }, 'Document parsing started');
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError || error instanceof PDFParsingError) {
      throw error;
    }
    logger.error(`Failed to start parsing document ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Perform actual PDF parsing using the enhanced PDF parsing service
async function performActualPDFParsing(documentId: number, filePath: string): Promise<void> {
  const { enhancedPdfParsingService } = await import('../services/enhancedPdfParsingService');
  const { enhancedParsingPreviewService } = await import('../services/enhancedParsingPreviewService');
  const { notificationService } = await import('../services/notificationService');
  
  try {
    // Parse the PDF document using enhanced service
    const parsingResult = await enhancedPdfParsingService.parsePDFDocument(filePath, documentId);
    
    // Create parsing session using enhanced preview service
    const sessionToken = await enhancedParsingPreviewService.createParsingSession(parsingResult, documentId);
    
    // Update document parsing log with completion status and session token
    await db('document_parsing_log')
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
    
    // Send WebSocket notification for parsing completion
    notificationService.notifyDocumentParsingComplete({
      documentId,
      status: 'completed',
      sessionToken,
      metadata: {
        awards_found: parsingResult.award ? 1 : 0,
        classifications_found: parsingResult.award?.classifications?.length || 0,
        processing_time: parsingResult.parsing_metadata?.parsing_duration_ms || 0
      }
    });
    
    logBusinessEvent('document_parsing_completed', {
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
  } catch (error) {
    logger.error(`Enhanced PDF parsing failed for document ${documentId}:`, error);
    await enhancedPdfParsingService.handleParsingFailure(documentId, error instanceof Error ? error : new Error('Unknown parsing error'));
    
    // Send WebSocket notification for parsing failure
    const { notificationService } = await import('../services/notificationService');
    notificationService.notifyDocumentParsingComplete({
      documentId,
      status: 'failed',
      error: error instanceof Error ? error.message : 'Unknown parsing error'
    });
  }
}

// Delete document and its log
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid document log ID');
  }
  
  try {
    const result = await db.transaction(async (trx) => {
      // Get document log
      const log = await trx('document_parsing_log')
        .select('*')
        .where('id', id)
        .first();
      
      if (!log) {
        throw new NotFoundError('Document log');
      }
      
      // Delete file if it exists
      if (fs.existsSync(log.file_path)) {
        fs.unlinkSync(log.file_path);
      }
      
      // Delete log record
      await trx('document_parsing_log').where('id', id).del();
      
      return log;
    });
    
    logBusinessEvent('document_deleted', {
      documentId: id,
      filename: result.filename
    });
    
    successResponse(res, null, 'Document deleted successfully');
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(`Failed to delete document ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Get document statistics
router.get('/stats/overview', asyncHandler(async (req: Request, res: Response) => {
  try {
    const [totalCount, statusCounts, recentCount] = await Promise.all([
      db('document_parsing_log').count('* as count').first(),
      db('document_parsing_log')
        .select('status')
        .count('* as count')
        .groupBy('status'),
      db('document_parsing_log')
        .where('uploaded_at', '>=', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
        .count('* as count')
        .first()
    ]);
    
    const stats = {
      total: parseInt(String(totalCount?.['count'] || '0')),
      byStatus: statusCounts.reduce((acc: any, item: any) => {
        acc[item.status] = parseInt(String(item['count']));
        return acc;
      }, {}),
      recentlyUploaded: parseInt(String(recentCount?.['count'] || '0'))
    };
    
    successResponse(res, stats, 'Document statistics retrieved successfully');
  } catch (error) {
    logger.error('Failed to retrieve document statistics:', error);
    throw handleDatabaseError(error);
  }
}));

export default router;