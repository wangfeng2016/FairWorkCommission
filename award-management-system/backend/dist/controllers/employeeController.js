"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../utils/database");
const logger_1 = require("../utils/logger");
const errorHandlers_1 = require("../utils/errorHandlers");
const router = (0, express_1.Router)();
router.get('/', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = Math.min(parseInt(req.query.limit) || 10, 100);
    const offset = (page - 1) * limit;
    const search = req.query.search;
    const classification = req.query.classification;
    const status = req.query.status;
    const sortBy = req.query.sortBy || 'created_at';
    const sortOrder = req.query.sortOrder || 'desc';
    try {
        let query = (0, database_1.db)('employees')
            .select('employees.*', 'classifications.name as classification_name', 'classifications.level as classification_level', 'awards.title as award_title', 'awards.code as award_code')
            .leftJoin('classifications', 'employees.classification_id', 'classifications.id')
            .leftJoin('awards', 'classifications.award_id', 'awards.id');
        let countQuery = (0, database_1.db)('employees').count('* as total');
        if (search) {
            const searchPattern = `%${search}%`;
            query = query.where(function () {
                this.where('employees.first_name', 'ilike', searchPattern)
                    .orWhere('employees.last_name', 'ilike', searchPattern)
                    .orWhere('employees.employee_id', 'ilike', searchPattern)
                    .orWhere('employees.email', 'ilike', searchPattern);
            });
            countQuery = countQuery.where(function () {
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
        const validSortFields = ['first_name', 'last_name', 'employee_id', 'hire_date', 'created_at', 'updated_at'];
        if (validSortFields.includes(sortBy)) {
            query = query.orderBy(`employees.${sortBy}`, sortOrder === 'asc' ? 'asc' : 'desc');
        }
        const [employees, countResult] = await Promise.all([
            query.limit(limit).offset(offset),
            countQuery.first()
        ]);
        const total = parseInt(countResult?.total || '0');
        (0, logger_1.logBusinessEvent)('employees_list_retrieved', {
            total,
            page,
            limit,
            filters: { search, classification, status },
            sort: { sortBy, sortOrder }
        });
        (0, errorHandlers_1.paginatedResponse)(res, employees, total, page, limit, 'Employees retrieved successfully');
    }
    catch (error) {
        logger_1.logger.error('Failed to retrieve employees:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.get('/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid employee ID');
    }
    try {
        const employee = await (0, database_1.db)('employees')
            .select('employees.*', 'classifications.name as classification_name', 'classifications.level as classification_level', 'classifications.base_rate as classification_base_rate', 'awards.title as award_title', 'awards.code as award_code')
            .leftJoin('classifications', 'employees.classification_id', 'classifications.id')
            .leftJoin('awards', 'classifications.award_id', 'awards.id')
            .where('employees.id', id)
            .first();
        if (!employee) {
            throw new errorHandlers_1.NotFoundError('Employee');
        }
        const result = {
            ...employee
        };
        (0, logger_1.logBusinessEvent)('employee_retrieved', { employeeId: id });
        (0, errorHandlers_1.successResponse)(res, result, 'Employee retrieved successfully');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError) {
            throw error;
        }
        logger_1.logger.error(`Failed to retrieve employee ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.post('/', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const employeeData = req.body;
    if (!employeeData.first_name || !employeeData.last_name || !employeeData.employee_id) {
        throw new errorHandlers_1.ValidationError('First name, last name, and employee ID are required');
    }
    try {
        const newEmployee = await database_1.db.transaction(async (trx) => {
            const existingEmployee = await trx('employees')
                .select('id')
                .where('employee_id', employeeData.employee_id)
                .first();
            if (existingEmployee) {
                throw new errorHandlers_1.ValidationError(`Employee with ID '${employeeData.employee_id}' already exists`);
            }
            if (employeeData.classification_id) {
                const classification = await trx('classifications')
                    .select('id')
                    .where('id', employeeData.classification_id)
                    .first();
                if (!classification) {
                    throw new errorHandlers_1.ValidationError('Classification not found');
                }
            }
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
        (0, logger_1.logBusinessEvent)('employee_created', {
            employeeId: newEmployee.id,
            employeeNumber: newEmployee.employee_id,
            name: `${newEmployee.first_name} ${newEmployee.last_name}`
        });
        (0, errorHandlers_1.successResponse)(res, newEmployee, 'Employee created successfully', 201);
    }
    catch (error) {
        if (error instanceof errorHandlers_1.ValidationError) {
            throw error;
        }
        logger_1.logger.error('Failed to create employee:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.put('/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid employee ID');
    }
    try {
        const updatedEmployee = await database_1.db.transaction(async (trx) => {
            const existingEmployee = await trx('employees')
                .select('*')
                .where('id', id)
                .first();
            if (!existingEmployee) {
                throw new errorHandlers_1.NotFoundError('Employee');
            }
            if (updateData.employee_id && updateData.employee_id !== existingEmployee.employee_id) {
                const idConflict = await trx('employees')
                    .select('id')
                    .where('employee_id', updateData.employee_id)
                    .whereNot('id', id)
                    .first();
                if (idConflict) {
                    throw new errorHandlers_1.ValidationError(`Employee with ID '${updateData.employee_id}' already exists`);
                }
            }
            if (updateData.classification_id && updateData.classification_id !== existingEmployee.classification_id) {
                const classification = await trx('classifications')
                    .select('id')
                    .where('id', updateData.classification_id)
                    .first();
                if (!classification) {
                    throw new errorHandlers_1.ValidationError('Classification not found');
                }
            }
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
        (0, logger_1.logBusinessEvent)('employee_updated', {
            employeeId: id,
            changes: Object.keys(updateData)
        });
        (0, errorHandlers_1.successResponse)(res, updatedEmployee, 'Employee updated successfully');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError || error instanceof errorHandlers_1.ValidationError) {
            throw error;
        }
        logger_1.logger.error(`Failed to update employee ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.delete('/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid employee ID');
    }
    try {
        const result = await database_1.db.transaction(async (trx) => {
            const existingEmployee = await trx('employees')
                .select('*')
                .where('id', id)
                .first();
            if (!existingEmployee) {
                throw new errorHandlers_1.NotFoundError('Employee');
            }
            await trx('employees').where('id', id).del();
            return existingEmployee;
        });
        (0, logger_1.logBusinessEvent)('employee_deleted', {
            employeeId: id,
            employeeNumber: result.employee_id,
            name: `${result.first_name} ${result.last_name}`
        });
        (0, errorHandlers_1.successResponse)(res, null, 'Employee deleted successfully');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError) {
            throw error;
        }
        logger_1.logger.error(`Failed to delete employee ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.get('/stats/overview', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    try {
        const [totalCount, statusCounts, typeCounts, recentCount] = await Promise.all([
            (0, database_1.db)('employees').count('* as count').first(),
            (0, database_1.db)('employees')
                .select('status')
                .count('* as count')
                .groupBy('status'),
            (0, database_1.db)('employees')
                .select('employment_type')
                .count('* as count')
                .groupBy('employment_type'),
            (0, database_1.db)('employees')
                .where('created_at', '>=', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
                .count('* as count')
                .first()
        ]);
        const stats = {
            total: parseInt(totalCount?.count || '0'),
            byStatus: statusCounts.reduce((acc, item) => {
                acc[item.status] = parseInt(item.count);
                return acc;
            }, {}),
            byEmploymentType: typeCounts.reduce((acc, item) => {
                acc[item.employment_type] = parseInt(item.count);
                return acc;
            }, {}),
            recentlyCreated: parseInt(recentCount?.count || '0')
        };
        (0, errorHandlers_1.successResponse)(res, stats, 'Employee statistics retrieved successfully');
    }
    catch (error) {
        logger_1.logger.error('Failed to retrieve employee statistics:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.get('/classification/:classificationId', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { classificationId } = req.params;
    if (!classificationId || isNaN(parseInt(classificationId))) {
        throw new errorHandlers_1.ValidationError('Invalid classification ID');
    }
    try {
        const employees = await (0, database_1.db)('employees')
            .select('employees.*', 'classifications.name as classification_name', 'classifications.level as classification_level')
            .leftJoin('classifications', 'employees.classification_id', 'classifications.id')
            .where('employees.classification_id', classificationId)
            .orderBy('employees.last_name', 'asc')
            .orderBy('employees.first_name', 'asc');
        (0, logger_1.logBusinessEvent)('employees_by_classification_retrieved', {
            classificationId,
            count: employees.length
        });
        (0, errorHandlers_1.successResponse)(res, employees, 'Employees retrieved successfully');
    }
    catch (error) {
        logger_1.logger.error(`Failed to retrieve employees for classification ${classificationId}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
exports.default = router;
//# sourceMappingURL=employeeController.js.map