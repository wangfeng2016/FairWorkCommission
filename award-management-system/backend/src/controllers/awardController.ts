// Award controller
// 遵循Linux之父的设计哲学：简洁的CRUD操作，明确的职责分离

import { Router, Request, Response } from 'express';
import { db } from '../utils/database';
import { logger, logBusinessEvent } from '../utils/logger';
import {
  successResponse,
  paginatedResponse,
  asyncHandler,
  NotFoundError,
  ValidationError,
  DatabaseError,
  handleDatabaseError
} from '../utils/errorHandlers';
import { Award, AwardCreateRequest, AwardUpdateRequest } from '../types';

const router = Router();

// Get all awards with pagination and filtering
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);
  const offset = (page - 1) * limit;
  
  const search = req.query.search as string;
  const status = req.query.status as string;
  const sortBy = req.query.sortBy as string || 'created_at';
  const sortOrder = req.query.sortOrder as string || 'desc';
  
  try {
    let query = db('awards').select('*');
    let countQuery = db('awards').count('* as total');
    
    // Apply filters
    if (search) {
      const searchPattern = `%${search}%`;
      query = query.where(function() {
        this.where('title', 'ilike', searchPattern)
            .orWhere('code', 'ilike', searchPattern)
            .orWhere('description', 'ilike', searchPattern);
      });
      countQuery = countQuery.where(function() {
        this.where('title', 'ilike', searchPattern)
            .orWhere('code', 'ilike', searchPattern)
            .orWhere('description', 'ilike', searchPattern);
      });
    }
    
    if (status) {
      query = query.where('status', status);
      countQuery = countQuery.where('status', status);
    }
    
    // Apply sorting
    const validSortFields = ['title', 'code', 'effective_date', 'created_at', 'updated_at'];
    if (validSortFields.includes(sortBy)) {
      query = query.orderBy(sortBy, sortOrder === 'asc' ? 'asc' : 'desc');
    }
    
    // Execute queries
    const [awards, countResult] = await Promise.all([
      query.limit(limit).offset(offset),
      countQuery.first()
    ]);
    
    const total = parseInt(countResult?.total || '0');
    
    logBusinessEvent('awards_list_retrieved', {
      total,
      page,
      limit,
      filters: { search, status },
      sort: { sortBy, sortOrder }
    });
    
    paginatedResponse(res, awards, total, page, limit, 'Awards retrieved successfully');
  } catch (error) {
    logger.error('Failed to retrieve awards:', error);
    throw handleDatabaseError(error);
  }
}));

// Get award by ID
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid award ID');
  }
  
  try {
    const award = await db('awards')
      .select('*')
      .where('id', id)
      .first();
    
    if (!award) {
      throw new NotFoundError('Award');
    }
    
    // Get related classifications
    const classifications = await db('classifications')
      .select('*')
      .where('award_id', id)
      .orderBy('level');
    
    // Get related rules
    const rules = await db('rules')
      .select('*')
      .where('award_id', id)
      .orderBy('priority', 'desc');
    
    const result = {
      ...award,
      classifications,
      rules
    };
    
    logBusinessEvent('award_retrieved', { awardId: id });
    
    successResponse(res, result, 'Award retrieved successfully');
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(`Failed to retrieve award ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Create new award
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const awardData: AwardCreateRequest = req.body;
  
  // Validate required fields
  if (!awardData.title || !awardData.code) {
    throw new ValidationError('Title and code are required');
  }
  
  try {
    const newAward = await db.transaction(async (trx) => {
      // Check if code already exists
      const existingAward = await trx('awards')
        .select('id')
        .where('code', awardData.code)
        .first();
      
      if (existingAward) {
        throw new ValidationError(`Award with code '${awardData.code}' already exists`);
      }
      
      // Insert award
      const [award] = await trx('awards')
        .insert({
          title: awardData.title,
          code: awardData.code,
          description: awardData.description,
          effective_date: awardData.effective_date,
          expiry_date: awardData.expiry_date,
          status: awardData.status || 'draft',
          source_url: awardData.source_url,
          document_path: awardData.document_path,
          metadata: awardData.metadata ? JSON.stringify(awardData.metadata) : null,
          created_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');
      
      return award;
    });
    
    logBusinessEvent('award_created', {
      awardId: newAward.id,
      code: newAward.code,
      title: newAward.title
    });
    
    successResponse(res, newAward, 'Award created successfully', 201);
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error;
    }
    logger.error('Failed to create award:', error);
    throw handleDatabaseError(error);
  }
}));

// Update award
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updateData: AwardUpdateRequest = req.body;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid award ID');
  }
  
  try {
    const updatedAward = await db.transaction(async (trx) => {
      // Check if award exists
      const existingAward = await trx('awards')
        .select('*')
        .where('id', id)
        .first();
      
      if (!existingAward) {
        throw new NotFoundError('Award');
      }
      
      // Check if code is being changed and if it conflicts
      if (updateData.code && updateData.code !== existingAward.code) {
        const codeConflict = await trx('awards')
          .select('id')
          .where('code', updateData.code)
          .whereNot('id', id)
          .first();
        
        if (codeConflict) {
          throw new ValidationError(`Award with code '${updateData.code}' already exists`);
        }
      }
      
      // Update award
      const [award] = await trx('awards')
        .where('id', id)
        .update({
          ...updateData,
          metadata: updateData.metadata ? JSON.stringify(updateData.metadata) : undefined,
          updated_at: new Date()
        })
        .returning('*');
      
      return award;
    });
    
    logBusinessEvent('award_updated', {
      awardId: id,
      changes: Object.keys(updateData)
    });
    
    successResponse(res, updatedAward, 'Award updated successfully');
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      throw error;
    }
    logger.error(`Failed to update award ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Delete award
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid award ID');
  }
  
  try {
    const result = await db.transaction(async (trx) => {
      // Check if award exists
      const existingAward = await trx('awards')
        .select('*')
        .where('id', id)
        .first();
      
      if (!existingAward) {
        throw new NotFoundError('Award');
      }
      
      // Check for dependent records
      const [classificationCount, ruleCount] = await Promise.all([
        trx('classifications').where('award_id', id).count('* as count').first(),
        trx('rules').where('award_id', id).count('* as count').first()
      ]);
      
      if (parseInt(classificationCount?.count || '0') > 0 || parseInt(ruleCount?.count || '0') > 0) {
        throw new ValidationError('Cannot delete award with existing classifications or rules');
      }
      
      // Delete award
      await trx('awards').where('id', id).del();
      
      return existingAward;
    });
    
    logBusinessEvent('award_deleted', {
      awardId: id,
      code: result.code,
      title: result.title
    });
    
    successResponse(res, null, 'Award deleted successfully');
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      throw error;
    }
    logger.error(`Failed to delete award ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Get award statistics
router.get('/stats/overview', asyncHandler(async (req: Request, res: Response) => {
  try {
    const [totalCount, statusCounts, recentCount] = await Promise.all([
      db('awards').count('* as count').first(),
      db('awards')
        .select('status')
        .count('* as count')
        .groupBy('status'),
      db('awards')
        .where('created_at', '>=', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
        .count('* as count')
        .first()
    ]);
    
    const stats = {
      total: parseInt(totalCount?.count || '0'),
      byStatus: statusCounts.reduce((acc: any, item: any) => {
        acc[item.status] = parseInt(item.count);
        return acc;
      }, {}),
      recentlyCreated: parseInt(recentCount?.count || '0')
    };
    
    successResponse(res, stats, 'Award statistics retrieved successfully');
  } catch (error) {
    logger.error('Failed to retrieve award statistics:', error);
    throw handleDatabaseError(error);
  }
}));

export default router;