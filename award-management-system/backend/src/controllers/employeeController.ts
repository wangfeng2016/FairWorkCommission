// Employee controller
// 遵循Linux之父的设计哲学：简洁的员工管理，明确的数据操作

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
import { Employee, EmployeeCreateRequest, EmployeeUpdateRequest } from '../types';

const router = Router();

// Get all employees with pagination and filtering
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = Math.min(parseInt(req.query.limit as string) || 10, 100);
  const offset = (page - 1) * limit;
  
  const search = req.query.search as string;
  const classification = req.query.classification as string;
  const status = req.query.status as string;
  const sortBy = req.query.sortBy as string || 'created_at';
  const sortOrder = req.query.sortOrder as string || 'desc';
  
  try {
    let query = db('employees')
      .select(
        'employees.*',
        'classifications.name as classification_name',
        'classifications.level as classification_level',
        'awards.title as award_title',
        'awards.code as award_code'
      )
      .leftJoin('classifications', 'employees.classification_id', 'classifications.id')
      .leftJoin('awards', 'classifications.award_id', 'awards.id');
    
    let countQuery = db('employees').count('* as total');
    
    // Apply filters
    if (search) {
      const searchPattern = `%${search}%`;
      query = query.where(function() {
        this.where('employees.first_name', 'ilike', searchPattern)
            .orWhere('employees.last_name', 'ilike', searchPattern)
            .orWhere('employees.employee_id', 'ilike', searchPattern)
            .orWhere('employees.email', 'ilike', searchPattern);
      });
      countQuery = countQuery.where(function() {
        this.where('first_name', 'ilike', searchPattern)
            .orWhere('last_name', 'ilike', searchPattern)
            .orWhere('employee_id', 'ilike', searchPattern)
            .orWhere('email', 'ilike', searchPattern);
      });
    }
    
    if (classification) {
      query = query.where('employees.classification_id', classification);
      countQuery = countQuery.where('classification_id', classification);
    }
    
    if (status) {
      query = query.where('employees.status', status);
      countQuery = countQuery.where('status', status);
    }
    
    // Apply sorting
    const validSortFields = ['first_name', 'last_name', 'employee_id', 'hire_date', 'created_at', 'updated_at'];
    if (validSortFields.includes(sortBy)) {
      query = query.orderBy(`employees.${sortBy}`, sortOrder === 'asc' ? 'asc' : 'desc');
    }
    
    // Execute queries
    const [employees, countResult] = await Promise.all([
      query.limit(limit).offset(offset),
      countQuery.first()
    ]);
    
    const total = parseInt(countResult?.total || '0');
    
    logBusinessEvent('employees_list_retrieved', {
      total,
      page,
      limit,
      filters: { search, classification, status },
      sort: { sortBy, sortOrder }
    });
    
    paginatedResponse(res, employees, total, page, limit, 'Employees retrieved successfully');
  } catch (error) {
    logger.error('Failed to retrieve employees:', error);
    throw handleDatabaseError(error);
  }
}));

// Get employee by ID
router.get('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid employee ID');
  }
  
  try {
    const employee = await db('employees')
      .select(
        'employees.*',
        'classifications.name as classification_name',
        'classifications.level as classification_level',
        'classifications.base_rate as classification_base_rate',
        'awards.title as award_title',
        'awards.code as award_code'
      )
      .leftJoin('classifications', 'employees.classification_id', 'classifications.id')
      .leftJoin('awards', 'classifications.award_id', 'awards.id')
      .where('employees.id', id)
      .first();
    
    if (!employee) {
      throw new NotFoundError('Employee');
    }
    
    // Get employee's leave entitlements
    const leaveEntitlements = await db('leave_entitlements')
      .select('*')
      .where('employee_id', id);
    
    const result = {
      ...employee,
      leave_entitlements: leaveEntitlements
    };
    
    logBusinessEvent('employee_retrieved', { employeeId: id });
    
    successResponse(res, result, 'Employee retrieved successfully');
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(`Failed to retrieve employee ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Create new employee
router.post('/', asyncHandler(async (req: Request, res: Response) => {
  const employeeData: EmployeeCreateRequest = req.body;
  
  // Validate required fields
  if (!employeeData.first_name || !employeeData.last_name || !employeeData.employee_id) {
    throw new ValidationError('First name, last name, and employee ID are required');
  }
  
  try {
    const newEmployee = await db.transaction(async (trx) => {
      // Check if employee ID already exists
      const existingEmployee = await trx('employees')
        .select('id')
        .where('employee_id', employeeData.employee_id)
        .first();
      
      if (existingEmployee) {
        throw new ValidationError(`Employee with ID '${employeeData.employee_id}' already exists`);
      }
      
      // Verify classification exists if provided
      if (employeeData.classification_id) {
        const classification = await trx('classifications')
          .select('id')
          .where('id', employeeData.classification_id)
          .first();
        
        if (!classification) {
          throw new ValidationError('Classification not found');
        }
      }
      
      // Insert employee
      const [employee] = await trx('employees')
        .insert({
          first_name: employeeData.first_name,
          last_name: employeeData.last_name,
          employee_id: employeeData.employee_id,
          email: employeeData.email,
          phone: employeeData.phone,
          classification_id: employeeData.classification_id,
          hire_date: employeeData.hire_date,
          employment_type: employeeData.employment_type || 'full_time',
          status: employeeData.status || 'active',
          metadata: employeeData.metadata ? JSON.stringify(employeeData.metadata) : null,
          created_at: new Date(),
          updated_at: new Date()
        })
        .returning('*');
      
      return employee;
    });
    
    logBusinessEvent('employee_created', {
      employeeId: newEmployee.id,
      employeeNumber: newEmployee.employee_id,
      name: `${newEmployee.first_name} ${newEmployee.last_name}`
    });
    
    successResponse(res, newEmployee, 'Employee created successfully', 201);
  } catch (error) {
    if (error instanceof ValidationError) {
      throw error;
    }
    logger.error('Failed to create employee:', error);
    throw handleDatabaseError(error);
  }
}));

// Update employee
router.put('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  const updateData: EmployeeUpdateRequest = req.body;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid employee ID');
  }
  
  try {
    const updatedEmployee = await db.transaction(async (trx) => {
      // Check if employee exists
      const existingEmployee = await trx('employees')
        .select('*')
        .where('id', id)
        .first();
      
      if (!existingEmployee) {
        throw new NotFoundError('Employee');
      }
      
      // Check if employee_id is being changed and if it conflicts
      if (updateData.employee_id && updateData.employee_id !== existingEmployee.employee_id) {
        const idConflict = await trx('employees')
          .select('id')
          .where('employee_id', updateData.employee_id)
          .whereNot('id', id)
          .first();
        
        if (idConflict) {
          throw new ValidationError(`Employee with ID '${updateData.employee_id}' already exists`);
        }
      }
      
      // Verify classification exists if being updated
      if (updateData.classification_id && updateData.classification_id !== existingEmployee.classification_id) {
        const classification = await trx('classifications')
          .select('id')
          .where('id', updateData.classification_id)
          .first();
        
        if (!classification) {
          throw new ValidationError('Classification not found');
        }
      }
      
      // Update employee
      const [employee] = await trx('employees')
        .where('id', id)
        .update({
          ...updateData,
          metadata: updateData.metadata ? JSON.stringify(updateData.metadata) : undefined,
          updated_at: new Date()
        })
        .returning('*');
      
      return employee;
    });
    
    logBusinessEvent('employee_updated', {
      employeeId: id,
      changes: Object.keys(updateData)
    });
    
    successResponse(res, updatedEmployee, 'Employee updated successfully');
  } catch (error) {
    if (error instanceof NotFoundError || error instanceof ValidationError) {
      throw error;
    }
    logger.error(`Failed to update employee ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Delete employee
router.delete('/:id', asyncHandler(async (req: Request, res: Response) => {
  const { id } = req.params;
  
  if (!id || isNaN(parseInt(id))) {
    throw new ValidationError('Invalid employee ID');
  }
  
  try {
    const result = await db.transaction(async (trx) => {
      // Check if employee exists
      const existingEmployee = await trx('employees')
        .select('*')
        .where('id', id)
        .first();
      
      if (!existingEmployee) {
        throw new NotFoundError('Employee');
      }
      
      // Delete related leave entitlements
      await trx('leave_entitlements').where('employee_id', id).del();
      
      // Delete employee
      await trx('employees').where('id', id).del();
      
      return existingEmployee;
    });
    
    logBusinessEvent('employee_deleted', {
      employeeId: id,
      employeeNumber: result.employee_id,
      name: `${result.first_name} ${result.last_name}`
    });
    
    successResponse(res, null, 'Employee deleted successfully');
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw error;
    }
    logger.error(`Failed to delete employee ${id}:`, error);
    throw handleDatabaseError(error);
  }
}));

// Get employee statistics
router.get('/stats/overview', asyncHandler(async (req: Request, res: Response) => {
  try {
    const [totalCount, statusCounts, typeCounts, recentCount] = await Promise.all([
      db('employees').count('* as count').first(),
      db('employees')
        .select('status')
        .count('* as count')
        .groupBy('status'),
      db('employees')
        .select('employment_type')
        .count('* as count')
        .groupBy('employment_type'),
      db('employees')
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
      byEmploymentType: typeCounts.reduce((acc: any, item: any) => {
        acc[item.employment_type] = parseInt(item.count);
        return acc;
      }, {}),
      recentlyCreated: parseInt(recentCount?.count || '0')
    };
    
    successResponse(res, stats, 'Employee statistics retrieved successfully');
  } catch (error) {
    logger.error('Failed to retrieve employee statistics:', error);
    throw handleDatabaseError(error);
  }
}));

// Get employees by classification
router.get('/classification/:classificationId', asyncHandler(async (req: Request, res: Response) => {
  const { classificationId } = req.params;
  
  if (!classificationId || isNaN(parseInt(classificationId))) {
    throw new ValidationError('Invalid classification ID');
  }
  
  try {
    const employees = await db('employees')
      .select(
        'employees.*',
        'classifications.name as classification_name',
        'classifications.level as classification_level'
      )
      .leftJoin('classifications', 'employees.classification_id', 'classifications.id')
      .where('employees.classification_id', classificationId)
      .orderBy('employees.last_name', 'asc')
      .orderBy('employees.first_name', 'asc');
    
    logBusinessEvent('employees_by_classification_retrieved', {
      classificationId,
      count: employees.length
    });
    
    successResponse(res, employees, 'Employees retrieved successfully');
  } catch (error) {
    logger.error(`Failed to retrieve employees for classification ${classificationId}:`, error);
    throw handleDatabaseError(error);
  }
}));

export default router;