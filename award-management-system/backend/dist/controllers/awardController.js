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
    const status = req.query.status;
    const sortBy = req.query.sortBy || 'created_at';
    const sortOrder = req.query.sortOrder || 'desc';
    try {
        let query = (0, database_1.db)('awards').select('*');
        let countQuery = (0, database_1.db)('awards').count('* as total');
        if (search) {
            const searchPattern = `%${search}%`;
            query = query.where(function () {
                this.where('title', 'ilike', searchPattern)
                    .orWhere('code', 'ilike', searchPattern)
                    .orWhere('description', 'ilike', searchPattern);
            });
            countQuery = countQuery.where(function () {
                this.where('title', 'ilike', searchPattern)
                    .orWhere('code', 'ilike', searchPattern)
                    .orWhere('description', 'ilike', searchPattern);
            });
        }
        if (status) {
            query = query.where('status', status);
            countQuery = countQuery.where('status', status);
        }
        const validSortFields = ['title', 'code', 'effective_date', 'created_at', 'updated_at'];
        if (validSortFields.includes(sortBy)) {
            query = query.orderBy(sortBy, sortOrder === 'asc' ? 'asc' : 'desc');
        }
        const [awards, countResult] = await Promise.all([
            query.limit(limit).offset(offset),
            countQuery.first()
        ]);
        const total = parseInt(countResult?.total || '0');
        (0, logger_1.logBusinessEvent)('awards_list_retrieved', {
            total,
            page,
            limit,
            filters: { search, status },
            sort: { sortBy, sortOrder }
        });
        (0, errorHandlers_1.paginatedResponse)(res, awards, total, page, limit, 'Awards retrieved successfully');
    }
    catch (error) {
        logger_1.logger.error('Failed to retrieve awards:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.get('/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid award ID');
    }
    try {
        const award = await (0, database_1.db)('awards')
            .select('*')
            .where('id', id)
            .first();
        if (!award) {
            throw new errorHandlers_1.NotFoundError('Award');
        }
        const classifications = await (0, database_1.db)('classifications')
            .select('*')
            .where('award_id', id)
            .orderBy('level');
        const result = {
            ...award,
            classifications
        };
        (0, logger_1.logBusinessEvent)('award_retrieved', { awardId: id });
        (0, errorHandlers_1.successResponse)(res, result, 'Award retrieved successfully');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError) {
            throw error;
        }
        logger_1.logger.error(`Failed to retrieve award ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.post('/', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const awardData = req.body;
    if (!awardData.title || !awardData.code) {
        throw new errorHandlers_1.ValidationError('Title and code are required');
    }
    try {
        const newAward = await database_1.db.transaction(async (trx) => {
            const existingAward = await trx('awards')
                .select('id')
                .where('code', awardData.code)
                .first();
            if (existingAward) {
                throw new errorHandlers_1.ValidationError(`Award with code '${awardData.code}' already exists`);
            }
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
        (0, logger_1.logBusinessEvent)('award_created', {
            awardId: newAward.id,
            code: newAward.code,
            title: newAward.title
        });
        (0, errorHandlers_1.successResponse)(res, newAward, 'Award created successfully', 201);
    }
    catch (error) {
        if (error instanceof errorHandlers_1.ValidationError) {
            throw error;
        }
        logger_1.logger.error('Failed to create award:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.put('/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid award ID');
    }
    try {
        const updatedAward = await database_1.db.transaction(async (trx) => {
            const existingAward = await trx('awards')
                .select('*')
                .where('id', id)
                .first();
            if (!existingAward) {
                throw new errorHandlers_1.NotFoundError('Award');
            }
            if (updateData.code && updateData.code !== existingAward.code) {
                const codeConflict = await trx('awards')
                    .select('id')
                    .where('code', updateData.code)
                    .whereNot('id', id)
                    .first();
                if (codeConflict) {
                    throw new errorHandlers_1.ValidationError(`Award with code '${updateData.code}' already exists`);
                }
            }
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
        (0, logger_1.logBusinessEvent)('award_updated', {
            awardId: id,
            changes: Object.keys(updateData)
        });
        (0, errorHandlers_1.successResponse)(res, updatedAward, 'Award updated successfully');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError || error instanceof errorHandlers_1.ValidationError) {
            throw error;
        }
        logger_1.logger.error(`Failed to update award ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.delete('/:id', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    const { id } = req.params;
    if (!id || isNaN(parseInt(id))) {
        throw new errorHandlers_1.ValidationError('Invalid award ID');
    }
    try {
        const result = await database_1.db.transaction(async (trx) => {
            const existingAward = await trx('awards')
                .select('*')
                .where('id', id)
                .first();
            if (!existingAward) {
                throw new errorHandlers_1.NotFoundError('Award');
            }
            const classificationCount = await trx('classifications').where('award_id', id).count('* as count').first();
            if (parseInt(classificationCount?.count || '0') > 0) {
                throw new errorHandlers_1.ValidationError('Cannot delete award with existing classifications');
            }
            await trx('awards').where('id', id).del();
            return existingAward;
        });
        (0, logger_1.logBusinessEvent)('award_deleted', {
            awardId: id,
            code: result.code,
            title: result.title
        });
        (0, errorHandlers_1.successResponse)(res, null, 'Award deleted successfully');
    }
    catch (error) {
        if (error instanceof errorHandlers_1.NotFoundError || error instanceof errorHandlers_1.ValidationError) {
            throw error;
        }
        logger_1.logger.error(`Failed to delete award ${id}:`, error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
router.get('/stats/overview', (0, errorHandlers_1.asyncHandler)(async (req, res) => {
    try {
        const [totalCount, statusCounts, recentCount] = await Promise.all([
            (0, database_1.db)('awards').count('* as count').first(),
            (0, database_1.db)('awards')
                .select('status')
                .count('* as count')
                .groupBy('status'),
            (0, database_1.db)('awards')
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
            recentlyCreated: parseInt(recentCount?.count || '0')
        };
        (0, errorHandlers_1.successResponse)(res, stats, 'Award statistics retrieved successfully');
    }
    catch (error) {
        logger_1.logger.error('Failed to retrieve award statistics:', error);
        throw (0, errorHandlers_1.handleDatabaseError)(error);
    }
}));
exports.default = router;
//# sourceMappingURL=awardController.js.map