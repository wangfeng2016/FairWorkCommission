// Rule controller
// 遵循Linux之父的设计哲学：简洁的规则管理，明确的业务逻辑

import { Router, Request, Response } from 'express';
import { db } from '../utils/database';
import { logger, logBusinessEvent } from '../utils/logger';
import {
  successResponse,
  paginatedResponse,
  asyncHandler,
  NotFoundError,
  ValidationError,
  handleDatabaseError
} from '../utils/errorHandlers';
import { Rule, RuleCreateRequest, RuleUpdateRequest } from '../types';

const router = Router();

// Get all rules with pagination and filtering
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);
  const offset = (page - 1) * limit;
  
  const awardId = req.query.award_id as string;
  const ruleType = req.query.rule_type as string;
  const status = req.query.status as string;
  const search = req.query.search as string;
  const sortBy = req.query.sortBy as string || 'priority';
  const sortOrder = req.query.sortOrder as string || 'desc';
  
  try {
    let query = db('rules')
      .select(
        'rules.*',
        'awards.title as award_title',
        'awards.code as award_code'
      )
      .leftJoin('awards', 'rules.award_id', 'awards.id');
    
    let countQuery = db('rules').count('* as total');
    
    // Apply filters
    if (awardId) {
      query = query.where('rules.award_id', awardId);
      countQuery = countQuery.where('award_id', awardId);
    }
    
    if (ruleType) {
      query = query.where('rules.category', ruleType);
      countQuery = countQuery.where('category', ruleType);
    }
    
    if (status) {
      query = query.where('rules.status', status);
      countQuery = countQuery.where('status', status);
    }
    
    if (search) {
      const searchPattern = `%${search}%`;
      query = query.where(function() {
        this.where('rules.name', 'ilike', searchPattern)
            .orWhere('rules.description', 'ilike', searchPattern);
      });
      countQuery = countQuery.where(function() {
        this.where('name', 'ilike', searchPattern)
            .orWhere('description', 'ilike', searchPattern);
      });
    }
    
    // Apply sorting
    const validSortFields = ['name', 'category', 'priority', 'created_at', 'updated_at'];
    if (validSortFields.includes(sortBy)) {
      query = query.orderBy(`rules.${sortBy}`, sortOrder === 'asc' ? 'asc' : 'desc');
    }
    
    // Execute queries
    const [rules, countResult] = await Promise.all([
      query.limit(limit).offset(offset),
      countQuery.first()
    ]);
    
    const total = parseInt(countResult?.total || '0');
    
    logBusinessEvent('rules_list_retrieved', {
      total,
      page,
      limit,
      filters: { awardId, ruleType, status, search },
      sort: { sortBy, sortOrder }
    });
    
    paginatedResponse(res, rules, total, page, limit, 'Rules retrieved successfully');
  } catch (error) {
    logger.error('Failed to retrieve rules:', error);
    throw handleDatabaseError(error);
  }
}));

// Get rule by ID
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid rule ID');
  }
  
  try {
    const rule = await db('rules')
      .select(
        'rules.*',
        'awards.title as award_title',
        'awards.code as award_code'
      )
      .leftJoin('awards', 'rules.award_id', 'awards.id')
      .where('rules.id', id)
      .first();
    
    if (!rule) {
      throw new NotFoundError('Rule');
    }
    
    // Get rule conditions
    const conditions = await db('rule_condition_mapping')
      .select(
        'rule_condition_mapping.*',
        'work_conditions.name as condition_name',
        'work_conditions.type as condition_type'
      )
      .leftJoin('work_conditions', 'rule_condition_mapping.condition_id', 'work_conditions.id')
      .where('rule_condition_mapping.rule_id', id);
    
    const result = {
      ...rule,
      conditions
    };
    
    logBusinessEvent('rule_retrieved', { ruleId: id });
    
    successResponse(res, result, 'Rule retrieved successfully');
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(`Failed to retrieve rule ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Create new rule
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const ruleData: RuleCreateRequest = req.body;
  
  // Validate required fields
  if (!ruleData.name || !ruleData.award_id || !ruleData.rule_type) {
    throw new ValidationError('Name, award_id, and rule_type are required');
  }
  
  try {
    const newRule = await db.transaction(async (trx) => {
      // Verify award exists
      const award = await trx('awards')
        .select('id')
        .where('id', ruleData.award_id)
        .first();
      
      if (!award) {
        throw new ValidationError('Award not found');
      }
      
      // Insert rule
      const [rule] = await trx('rules')
        .insert({
          name: ruleData.name,
          description: ruleData.description,
          award_id: ruleData.award_id,
          category: ruleData.rule_type,
          conditions: ruleData.conditions ? JSON.stringify(ruleData.conditions) : null,
          actions: ruleData.actions ? JSON.stringify(ruleData.actions) : null,
          priority: ruleData.priority || 0,
          status: ruleData.status || 'active',
          metadata: ruleData.metadata ? JSON.stringify(ruleData.metadata) : null,
          created_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');
      
      // Insert rule conditions if provided
      if (ruleData.condition_ids && ruleData.condition_ids.length > 0) {
        const conditionMappings = ruleData.condition_ids.map(conditionId => ({
          rule_id: rule.id,
          condition_id: conditionId,
          created_at: new Date()
        }));
        
        await trx('rule_condition_mapping').insert(conditionMappings);
      }
      
      return rule;
    });
    
    logBusinessEvent('rule_created', {
      ruleId: newRule.id,
      name: newRule.name,
      awardId: newRule.award_id,
      ruleType: newRule.category
    });
    
    successResponse(res, newRule, 'Rule created successfully', 201);
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error;
    }
    logger.error('Failed to create rule:', error);
    throw handleDatabaseError(error);
  }
}));

// Update rule
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updateData: RuleUpdateRequest = req.body;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid rule ID');
  }
  
  try {
    const updatedRule = await db.transaction(async (trx) => {
      // Check if rule exists
      const existingRule = await trx('rules')
        .select('*')
        .where('id', id)
        .first();
      
      if (!existingRule) {
        throw new NotFoundError('Rule');
      }
      
      // Verify award exists if award_id is being updated
      if (updateData.award_id && updateData.award_id !== existingRule.award_id) {
        const award = await trx('awards')
          .select('id')
          .where('id', updateData.award_id)
          .first();
        
        if (!award) {
          throw new ValidationError('Award not found');
        }
      }
      
      // Update rule
      const updateFields: any = {
        ...updateData,
        conditions: updateData.conditions ? JSON.stringify(updateData.conditions) : undefined,
        actions: updateData.actions ? JSON.stringify(updateData.actions) : undefined,
        metadata: updateData.metadata ? JSON.stringify(updateData.metadata) : undefined,
        updated_at: new Date()
      };
      
      // Map rule_type to category field
      if (updateData.rule_type !== undefined) {
        updateFields.category = updateData.rule_type;
        delete updateFields.rule_type;
      }
      
      const [rule] = await trx('rules')
        .where('id', id)
        .update(updateFields)
        .returning('*');
      
      // Update rule conditions if provided
      if (updateData.condition_ids !== undefined) {
        // Remove existing mappings
        await trx('rule_condition_mapping').where('rule_id', id).del();
        
        // Insert new mappings
        if (updateData.condition_ids.length > 0) {
          const conditionMappings = updateData.condition_ids.map(conditionId => ({
            rule_id: parseInt(id),
            condition_id: conditionId,
            created_at: new Date()
          }));
          
          await trx('rule_condition_mapping').insert(conditionMappings);
        }
      }
      
      return rule;
    });
    
    logBusinessEvent('rule_updated', {
      ruleId: id,
      changes: Object.keys(updateData)
    });
    
    successResponse(res, updatedRule, 'Rule updated successfully');
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      throw error;
    }
    logger.error(`Failed to update rule ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Delete rule
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid rule ID');
  }
  
  try {
    const result = await db.transaction(async (trx) => {
      // Check if rule exists
      const existingRule = await trx('rules')
        .select('*')
        .where('id', id)
        .first();
      
      if (!existingRule) {
        throw new NotFoundError('Rule');
      }
      
      // Delete rule condition mappings
      await trx('rule_condition_mapping').where('rule_id', id).del();
      
      // Delete rule
      await trx('rules').where('id', id).del();
      
      return existingRule;
    });
    
    logBusinessEvent('rule_deleted', {
      ruleId: id,
      name: result.name,
      awardId: result.award_id
    });
    
    successResponse(res, null, 'Rule deleted successfully');
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(`Failed to delete rule ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Get rules by award ID
router.get('/award/:awardId', asyncHandler(async (req: Request, res: Response) => {
  const { awardId } = req.params;
  
  if (!awardId || isNaN(parseInt(awardId))) {
    throw new ValidationError('Invalid award ID');
  }
  
  try {
    const rules = await db('rules')
      .select('*')
      .where('award_id', awardId)
      .orderBy('priority', 'desc')
      .orderBy('created_at', 'asc');
    
    logBusinessEvent('rules_by_award_retrieved', { awardId, count: rules.length });
    
    successResponse(res, rules, 'Rules retrieved successfully');
  } catch (error) {
    logger.error(`Failed to retrieve rules for award ${awardId}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Get rule statistics
router.get('/stats/overview', asyncHandler(async (req: Request, res: Response) => {
  try {
    const [totalCount, typeCounts, statusCounts] = await Promise.all([
      db('rules').count('* as count').first(),
      db('rules')
        .select('category')
        .count('* as count')
        .groupBy('category'),
      db('rules')
        .select('status')
        .count('* as count')
        .groupBy('status')
    ]);
    
    const stats = {
      total: parseInt(totalCount?.count || '0'),
      byType: typeCounts.reduce((acc: any, item: any) => {
        acc[item.category] = parseInt(item.count);
        return acc;
      }, {}),
      byStatus: statusCounts.reduce((acc: any, item: any) => {
        acc[item.status] = parseInt(item.count);
        return acc;
      }, {})
    };
    
    successResponse(res, stats, 'Rule statistics retrieved successfully');
  } catch (error) {
    logger.error('Failed to retrieve rule statistics:', error);
    throw handleDatabaseError(error);
  }
}));

export default router;