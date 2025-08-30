// 数据迁移工具
// 将现有解析结果迁移到新的增强数据结构
// 处理从旧的简化结构到新的层次化结构的转换

import { db } from './database';
import { logger } from './logger';
import { 
  ExtractedAward,
  ExtractedClassification,
  ExtractedPayComponent,
  ExtractedLeaveEntitlement
} from '../types';

export interface MigrationResult {
  migratedAwards: number;
  migratedClassifications: number;
  migratedPayComponents: number;
  migratedLeaveEntitlements: number;
  errors: string[];
  warnings: string[];
}

export interface MigrationOptions {
  dryRun?: boolean;
  batchSize?: number;
  skipExisting?: boolean;
  validateData?: boolean;
}

export class DataMigrationTool {
  
  /**
   * 执行完整的数据迁移
   */
  async migrateAllData(options: MigrationOptions = {}): Promise<MigrationResult> {
    const {
      dryRun = false,
      batchSize = 100,
      skipExisting = true,
      validateData = true
    } = options;
    
    const result: MigrationResult = {
      migratedAwards: 0,
      migratedClassifications: 0,
      migratedPayComponents: 0,
      migratedLeaveEntitlements: 0,
      errors: [],
      warnings: []
    };
    
    logger.info('Starting data migration', { dryRun, batchSize, skipExisting, validateData });
    
    try {
      // 1. 迁移Awards
      const awardResult = await this.migrateAwards({ dryRun, batchSize, skipExisting, validateData });
      result.migratedAwards = awardResult.migrated;
      result.errors.push(...awardResult.errors);
      result.warnings.push(...awardResult.warnings);
      
      // 2. 迁移Classifications
      const classificationResult = await this.migrateClassifications({ dryRun, batchSize, skipExisting, validateData });
      result.migratedClassifications = classificationResult.migrated;
      result.errors.push(...classificationResult.errors);
      result.warnings.push(...classificationResult.warnings);
      
      // 3. PayComponents 已通过增强版解析直接创建，无需迁移
      
      // 4. 创建默认的LeaveEntitlements
      const leaveResult = await this.createDefaultLeaveEntitlements({ dryRun, batchSize, skipExisting });
      result.migratedLeaveEntitlements = leaveResult.migrated;
      result.errors.push(...leaveResult.errors);
      result.warnings.push(...leaveResult.warnings);
      
      logger.info('Data migration completed', result);
      
    } catch (error) {
      logger.error('Data migration failed', { error: error.message });
      result.errors.push(`Migration failed: ${error.message}`);
    }
    
    return result;
  }
  
  /**
   * 迁移Awards数据
   */
  private async migrateAwards(options: MigrationOptions): Promise<{
    migrated: number;
    errors: string[];
    warnings: string[];
  }> {
    const { dryRun, batchSize, skipExisting, validateData } = options;
    const errors: string[] = [];
    const warnings: string[] = [];
    let migrated = 0;
    
    try {
      // 获取旧的awards数据
      const oldAwards = await db('awards')
        .select('*')
        .orderBy('id');
      
      logger.info(`Found ${oldAwards.length} awards to migrate`);
      
      for (let i = 0; i < oldAwards.length; i += batchSize!) {
        const batch = oldAwards.slice(i, i + batchSize!);
        
        for (const oldAward of batch) {
          try {
            // 检查是否已存在
            if (skipExisting) {
              const existing = await db('awards')
                .where('award_id', oldAward.award_id)
                .first();
              
              if (existing && existing.confidence_score !== null) {
                warnings.push(`Award ${oldAward.award_id} already migrated, skipping`);
                continue;
              }
            }
            
            // 转换数据结构
            const migratedAward = this.transformAwardData(oldAward);
            
            // 验证数据
            if (validateData && !this.validateAwardData(migratedAward)) {
              errors.push(`Invalid award data for ${oldAward.award_id}`);
              continue;
            }
            
            if (!dryRun) {
              // 更新现有记录或插入新记录
              await db('awards')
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
            
          } catch (error) {
            errors.push(`Failed to migrate award ${oldAward.award_id}: ${error.message}`);
          }
        }
      }
      
    } catch (error) {
      errors.push(`Awards migration failed: ${error.message}`);
    }
    
    return { migrated, errors, warnings };
  }
  
  /**
   * 迁移Classifications数据
   */
  private async migrateClassifications(options: MigrationOptions): Promise<{
    migrated: number;
    errors: string[];
    warnings: string[];
  }> {
    const { dryRun, batchSize, skipExisting, validateData } = options;
    const errors: string[] = [];
    const warnings: string[] = [];
    let migrated = 0;
    
    try {
      // 获取旧的classifications数据
      const oldClassifications = await db('classifications')
        .select('*')
        .orderBy('id');
      
      logger.info(`Found ${oldClassifications.length} classifications to migrate`);
      
      for (let i = 0; i < oldClassifications.length; i += batchSize!) {
        const batch = oldClassifications.slice(i, i + batchSize!);
        
        for (const oldClassification of batch) {
          try {
            // 检查是否已存在
            if (skipExisting) {
              const existing = await db('classifications')
                .where('id', oldClassification.id)
                .where('confidence_score', '!=', null)
                .first();
              
              if (existing) {
                warnings.push(`Classification ${oldClassification.id} already migrated, skipping`);
                continue;
              }
            }
            
            // 转换数据结构
            const migratedClassification = this.transformClassificationData(oldClassification);
            
            // 验证数据
            if (validateData && !this.validateClassificationData(migratedClassification)) {
              errors.push(`Invalid classification data for ${oldClassification.id}`);
              continue;
            }
            
            if (!dryRun) {
              // 更新现有记录
              await db('classifications')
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
            
          } catch (error) {
            errors.push(`Failed to migrate classification ${oldClassification.id}: ${error.message}`);
          }
        }
      }
      
    } catch (error) {
      errors.push(`Classifications migration failed: ${error.message}`);
    }
    
    return { migrated, errors, warnings };
  }
  

  
  /**
   * 创建默认的LeaveEntitlements
   */
  private async createDefaultLeaveEntitlements(options: MigrationOptions): Promise<{
    migrated: number;
    errors: string[];
    warnings: string[];
  }> {
    const { dryRun, skipExisting } = options;
    const errors: string[] = [];
    const warnings: string[] = [];
    let migrated = 0;
    
    try {
      // 获取所有awards
      const awards = await db('awards').select('id', 'award_id');
      
      for (const award of awards) {
        try {
          // 检查是否已存在LeaveEntitlements
          if (skipExisting) {
            const existing = await db('enhanced_leave_entitlements')
              .where('award_id', award.id)
              .first();
            
            if (existing) {
              warnings.push(`Leave entitlements for award ${award.award_id} already exist, skipping`);
              continue;
            }
          }
          
          // 创建默认的休假权利
          const defaultLeaveEntitlements = this.createDefaultLeaveEntitlementsForAward(award.id);
          
          if (!dryRun) {
            for (const leaveEntitlement of defaultLeaveEntitlements) {
              await db('enhanced_leave_entitlements').insert({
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
          
        } catch (error) {
          errors.push(`Failed to create leave entitlements for award ${award.award_id}: ${error.message}`);
        }
      }
      
    } catch (error) {
      errors.push(`Leave entitlements creation failed: ${error.message}`);
    }
    
    return { migrated, errors, warnings };
  }
  
  /**
   * 转换Award数据结构
   */
  private transformAwardData(oldAward: any): ExtractedAward {
    return {
      awardId: oldAward.award_id || `AWARD_${oldAward.id}`,
      awardName: oldAward.award_name || 'Unknown Award',
      industry: oldAward.industry || 'General',
      effectiveDate: oldAward.effective_date || new Date().toISOString(),
      publishedDate: oldAward.published_date || new Date().toISOString(),
      confidence_score: 0.7, // 默认置信度
      raw_text: oldAward.raw_text || '',
      extracted_from_page: oldAward.extracted_from_page || 1,
      classifications: [],
      globalPayComponents: [],
      leaveEntitlements: []
    };
  }
  
  /**
   * 转换Classification数据结构
   */
  private transformClassificationData(oldClassification: any): ExtractedClassification {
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
  


  
  /**
   * 创建默认的休假权利
   */
  private createDefaultLeaveEntitlementsForAward(awardId: number): ExtractedLeaveEntitlement[] {
    return [
      {
        type: 'annual_leave',
        entitlementHours: 152, // 4周年假
        accrualRate: 2.92, // 每周累积小时
        conditions: 'Standard annual leave entitlement',
        applicableClassifications: ['all'],
        confidence_score: 0.5,
        awardId
      },
      {
        type: 'sick_leave',
        entitlementHours: 76, // 2周病假
        accrualRate: 1.46, // 每周累积小时
        conditions: 'Standard sick leave entitlement',
        applicableClassifications: ['all'],
        confidence_score: 0.5,
        awardId
      }
    ];
  }
  
  /**
   * 确定PayComponent类型
   */
  private determinePayComponentType(ruleText: string): 'penalty_rate' | 'allowance' | 'base_rate' {
    const text = ruleText.toLowerCase();
    
    if (text.includes('overtime') || text.includes('penalty') || text.includes('loading')) {
      return 'penalty_rate';
    } else if (text.includes('allowance') || text.includes('bonus')) {
      return 'allowance';
    } else {
      return 'base_rate';
    }
  }
  
  /**
   * 提取计算方法
   */
  private extractCalculationMethod(ruleText: string): string {
    const text = ruleText.toLowerCase();
    
    if (text.includes('percentage') || text.includes('%')) {
      return 'percentage';
    } else if (text.includes('fixed') || text.includes('flat')) {
      return 'fixed_amount';
    } else if (text.includes('multiplier') || text.includes('times')) {
      return 'multiplier';
    } else {
      return 'percentage';
    }
  }
  
  /**
   * 提取计算值
   */
  private extractCalculationValue(ruleText: string): number {
    // 尝试从文本中提取数字
    const matches = ruleText.match(/\d+(?:\.\d+)?/g);
    if (matches && matches.length > 0) {
      return parseFloat(matches[0]);
    }
    return 1.0; // 默认值
  }
  
  /**
   * 提取基础费率
   */
  private extractBaseRate(ruleText: string): string | undefined {
    const text = ruleText.toLowerCase();
    
    if (text.includes('ordinary') || text.includes('base')) {
      return 'ordinary_rate';
    } else if (text.includes('minimum')) {
      return 'minimum_rate';
    }
    
    return undefined;
  }
  
  /**
   * 提取条件
   */
  private extractConditions(ruleText: string): any[] {
    // 简单的条件提取逻辑
    const conditions: any[] = [];
    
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
  
  /**
   * 验证Award数据
   */
  private validateAwardData(award: ExtractedAward): boolean {
    return !!(award.awardId && award.awardName && award.industry);
  }
  
  /**
   * 验证Classification数据
   */
  private validateClassificationData(classification: ExtractedClassification): boolean {
    return !!(classification.id && classification.category && classification.title);
  }
  
  /**
   * 验证PayComponent数据
   */
  private validatePayComponentData(payComponent: ExtractedPayComponent): boolean {
    return !!(payComponent.id && payComponent.type && payComponent.name && payComponent.calculation);
  }
  
  /**
   * 获取迁移状态
   */
  async getMigrationStatus(): Promise<{
    totalAwards: number;
    migratedAwards: number;
    totalClassifications: number;
    migratedClassifications: number;
    totalPayComponents: number;
    totalLeaveEntitlements: number;
  }> {
    const [awards, migratedAwards, classifications, migratedClassifications, payComponents, leaveEntitlements] = await Promise.all([
      db('awards').count('* as count').first(),
      db('awards').whereNotNull('confidence_score').count('* as count').first(),
      db('classifications').count('* as count').first(),
      db('classifications').whereNotNull('confidence_score').count('* as count').first(),
      db('pay_components').count('* as count').first(),
      db('enhanced_leave_entitlements').count('* as count').first()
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

export const dataMigrationTool = new DataMigrationTool();