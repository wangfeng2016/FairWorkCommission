"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.dataMigrationTool = exports.DataMigrationTool = void 0;
const database_1 = require("./database");
const logger_1 = require("./logger");
class DataMigrationTool {
    async migrateAllData(options = {}) {
        const { dryRun = false, batchSize = 100, skipExisting = true, validateData = true } = options;
        const result = {
            migratedAwards: 0,
            migratedClassifications: 0,
            migratedPayComponents: 0,
            migratedLeaveEntitlements: 0,
            errors: [],
            warnings: []
        };
        logger_1.logger.info('Starting data migration', { dryRun, batchSize, skipExisting, validateData });
        try {
            const awardResult = await this.migrateAwards({ dryRun, batchSize, skipExisting, validateData });
            result.migratedAwards = awardResult.migrated;
            result.errors.push(...awardResult.errors);
            result.warnings.push(...awardResult.warnings);
            const classificationResult = await this.migrateClassifications({ dryRun, batchSize, skipExisting, validateData });
            result.migratedClassifications = classificationResult.migrated;
            result.errors.push(...classificationResult.errors);
            result.warnings.push(...classificationResult.warnings);
            const leaveResult = await this.createDefaultLeaveEntitlements({ dryRun, batchSize, skipExisting });
            result.migratedLeaveEntitlements = leaveResult.migrated;
            result.errors.push(...leaveResult.errors);
            result.warnings.push(...leaveResult.warnings);
            logger_1.logger.info('Data migration completed', result);
        }
        catch (error) {
            logger_1.logger.error('Data migration failed', { error: error.message });
            result.errors.push(`Migration failed: ${error.message}`);
        }
        return result;
    }
    async migrateAwards(options) {
        const { dryRun, batchSize, skipExisting, validateData } = options;
        const errors = [];
        const warnings = [];
        let migrated = 0;
        try {
            const oldAwards = await (0, database_1.db)('awards')
                .select('*')
                .orderBy('id');
            logger_1.logger.info(`Found ${oldAwards.length} awards to migrate`);
            for (let i = 0; i < oldAwards.length; i += batchSize) {
                const batch = oldAwards.slice(i, i + batchSize);
                for (const oldAward of batch) {
                    try {
                        if (skipExisting) {
                            const existing = await (0, database_1.db)('awards')
                                .where('award_id', oldAward.award_id)
                                .first();
                            if (existing && existing.confidence_score !== null) {
                                warnings.push(`Award ${oldAward.award_id} already migrated, skipping`);
                                continue;
                            }
                        }
                        const migratedAward = this.transformAwardData(oldAward);
                        if (validateData && !this.validateAwardData(migratedAward)) {
                            errors.push(`Invalid award data for ${oldAward.award_id}`);
                            continue;
                        }
                        if (!dryRun) {
                            await (0, database_1.db)('awards')
                                .where('id', oldAward.id)
                                .update({
                                award_id: migratedAward.awardId,
                                published_date: migratedAward.publishedDate,
                                raw_text: migratedAward.raw_text,
                                confidence_score: migratedAward.confidence_score,
                                extracted_from_page: migratedAward.extracted_from_page,
                                updated_at: new Date()
                            });
                        }
                        migrated++;
                    }
                    catch (error) {
                        errors.push(`Failed to migrate award ${oldAward.award_id}: ${error.message}`);
                    }
                }
            }
        }
        catch (error) {
            errors.push(`Awards migration failed: ${error.message}`);
        }
        return { migrated, errors, warnings };
    }
    async migrateClassifications(options) {
        const { dryRun, batchSize, skipExisting, validateData } = options;
        const errors = [];
        const warnings = [];
        let migrated = 0;
        try {
            const oldClassifications = await (0, database_1.db)('classifications')
                .select('*')
                .orderBy('id');
            logger_1.logger.info(`Found ${oldClassifications.length} classifications to migrate`);
            for (let i = 0; i < oldClassifications.length; i += batchSize) {
                const batch = oldClassifications.slice(i, i + batchSize);
                for (const oldClassification of batch) {
                    try {
                        if (skipExisting) {
                            const existing = await (0, database_1.db)('classifications')
                                .where('id', oldClassification.id)
                                .where('confidence_score', '!=', null)
                                .first();
                            if (existing) {
                                warnings.push(`Classification ${oldClassification.id} already migrated, skipping`);
                                continue;
                            }
                        }
                        const migratedClassification = this.transformClassificationData(oldClassification);
                        if (validateData && !this.validateClassificationData(migratedClassification)) {
                            errors.push(`Invalid classification data for ${oldClassification.id}`);
                            continue;
                        }
                        if (!dryRun) {
                            await (0, database_1.db)('classifications')
                                .where('id', oldClassification.id)
                                .update({
                                classification_id: migratedClassification.id,
                                category: migratedClassification.category,
                                grade: migratedClassification.grade,
                                level_number: migratedClassification.level,
                                title: migratedClassification.title,
                                weekly_rate: migratedClassification.weeklyRate,
                                hourly_rate: migratedClassification.hourlyRate,
                                confidence_score: migratedClassification.confidence_score,
                                raw_text: migratedClassification.raw_text,
                                extracted_from_page: migratedClassification.extracted_from_page,
                                updated_at: new Date()
                            });
                        }
                        migrated++;
                    }
                    catch (error) {
                        errors.push(`Failed to migrate classification ${oldClassification.id}: ${error.message}`);
                    }
                }
            }
        }
        catch (error) {
            errors.push(`Classifications migration failed: ${error.message}`);
        }
        return { migrated, errors, warnings };
    }
    async createDefaultLeaveEntitlements(options) {
        const { dryRun, skipExisting } = options;
        const errors = [];
        const warnings = [];
        let migrated = 0;
        try {
            const awards = await (0, database_1.db)('awards').select('id', 'award_id');
            for (const award of awards) {
                try {
                    if (skipExisting) {
                        const existing = await (0, database_1.db)('enhanced_leave_entitlements')
                            .where('award_id', award.id)
                            .first();
                        if (existing) {
                            warnings.push(`Leave entitlements for award ${award.award_id} already exist, skipping`);
                            continue;
                        }
                    }
                    const defaultLeaveEntitlements = this.createDefaultLeaveEntitlementsForAward(award.id);
                    if (!dryRun) {
                        for (const leaveEntitlement of defaultLeaveEntitlements) {
                            await (0, database_1.db)('enhanced_leave_entitlements').insert({
                                award_id: leaveEntitlement.awardId,
                                type: leaveEntitlement.type,
                                entitlement_hours: leaveEntitlement.entitlementHours,
                                accrual_rate: leaveEntitlement.accrualRate,
                                conditions: leaveEntitlement.conditions,
                                applicable_classifications: JSON.stringify(leaveEntitlement.applicableClassifications),
                                confidence_score: leaveEntitlement.confidence_score,
                                created_at: new Date(),
                                updated_at: new Date()
                            });
                        }
                    }
                    migrated += defaultLeaveEntitlements.length;
                }
                catch (error) {
                    errors.push(`Failed to create leave entitlements for award ${award.award_id}: ${error.message}`);
                }
            }
        }
        catch (error) {
            errors.push(`Leave entitlements creation failed: ${error.message}`);
        }
        return { migrated, errors, warnings };
    }
    transformAwardData(oldAward) {
        return {
            awardId: oldAward.award_id || `AWARD_${oldAward.id}`,
            awardName: oldAward.award_name || 'Unknown Award',
            industry: oldAward.industry || 'General',
            effectiveDate: oldAward.effective_date || new Date().toISOString(),
            publishedDate: oldAward.published_date || new Date().toISOString(),
            confidence_score: 0.7,
            raw_text: oldAward.raw_text || '',
            extracted_from_page: oldAward.extracted_from_page || 1,
            classifications: [],
            globalPayComponents: [],
            leaveEntitlements: []
        };
    }
    transformClassificationData(oldClassification) {
        return {
            id: oldClassification.classification_id || `CLASS_${oldClassification.id}`,
            category: oldClassification.category || 'General',
            grade: oldClassification.grade || 1,
            level: oldClassification.level_number || 1,
            title: oldClassification.title || 'Classification',
            weeklyRate: oldClassification.weekly_rate || 0,
            hourlyRate: oldClassification.hourly_rate || 0,
            confidence_score: 0.7,
            raw_text: oldClassification.raw_text || '',
            extracted_from_page: oldClassification.extracted_from_page || 1,
            payComponents: []
        };
    }
    createDefaultLeaveEntitlementsForAward(awardId) {
        return [
            {
                type: 'annual_leave',
                entitlementHours: 152,
                accrualRate: 2.92,
                conditions: 'Standard annual leave entitlement',
                applicableClassifications: ['all'],
                confidence_score: 0.5,
                awardId
            },
            {
                type: 'sick_leave',
                entitlementHours: 76,
                accrualRate: 1.46,
                conditions: 'Standard sick leave entitlement',
                applicableClassifications: ['all'],
                confidence_score: 0.5,
                awardId
            }
        ];
    }
    determinePayComponentType(ruleText) {
        const text = ruleText.toLowerCase();
        if (text.includes('overtime') || text.includes('penalty') || text.includes('loading')) {
            return 'penalty_rate';
        }
        else if (text.includes('allowance') || text.includes('bonus')) {
            return 'allowance';
        }
        else {
            return 'base_rate';
        }
    }
    extractCalculationMethod(ruleText) {
        const text = ruleText.toLowerCase();
        if (text.includes('percentage') || text.includes('%')) {
            return 'percentage';
        }
        else if (text.includes('fixed') || text.includes('flat')) {
            return 'fixed_amount';
        }
        else if (text.includes('multiplier') || text.includes('times')) {
            return 'multiplier';
        }
        else {
            return 'percentage';
        }
    }
    extractCalculationValue(ruleText) {
        const matches = ruleText.match(/\d+(?:\.\d+)?/g);
        if (matches && matches.length > 0) {
            return parseFloat(matches[0]);
        }
        return 1.0;
    }
    extractBaseRate(ruleText) {
        const text = ruleText.toLowerCase();
        if (text.includes('ordinary') || text.includes('base')) {
            return 'ordinary_rate';
        }
        else if (text.includes('minimum')) {
            return 'minimum_rate';
        }
        return undefined;
    }
    extractConditions(ruleText) {
        const conditions = [];
        const text = ruleText.toLowerCase();
        if (text.includes('after') && text.includes('hours')) {
            const hoursMatch = text.match(/after\s+(\d+)\s+hours/);
            if (hoursMatch) {
                conditions.push({
                    type: 'hours_worked',
                    operator: 'greater_than',
                    value: parseInt(hoursMatch[1])
                });
            }
        }
        if (text.includes('weekend') || text.includes('saturday') || text.includes('sunday')) {
            conditions.push({
                type: 'day_of_week',
                operator: 'in',
                value: ['saturday', 'sunday']
            });
        }
        return conditions;
    }
    validateAwardData(award) {
        return !!(award.awardId && award.awardName && award.industry);
    }
    validateClassificationData(classification) {
        return !!(classification.id && classification.category && classification.title);
    }
    validatePayComponentData(payComponent) {
        return !!(payComponent.id && payComponent.type && payComponent.name && payComponent.calculation);
    }
    async getMigrationStatus() {
        const [awards, migratedAwards, classifications, migratedClassifications, payComponents, leaveEntitlements] = await Promise.all([
            (0, database_1.db)('awards').count('* as count').first(),
            (0, database_1.db)('awards').whereNotNull('confidence_score').count('* as count').first(),
            (0, database_1.db)('classifications').count('* as count').first(),
            (0, database_1.db)('classifications').whereNotNull('confidence_score').count('* as count').first(),
            (0, database_1.db)('pay_components').count('* as count').first(),
            (0, database_1.db)('enhanced_leave_entitlements').count('* as count').first()
        ]);
        return {
            totalAwards: awards?.count || 0,
            migratedAwards: migratedAwards?.count || 0,
            totalClassifications: classifications?.count || 0,
            migratedClassifications: migratedClassifications?.count || 0,
            totalPayComponents: payComponents?.count || 0,
            totalLeaveEntitlements: leaveEntitlements?.count || 0
        };
    }
}
exports.DataMigrationTool = DataMigrationTool;
exports.dataMigrationTool = new DataMigrationTool();
//# sourceMappingURL=dataMigrationTool.js.map