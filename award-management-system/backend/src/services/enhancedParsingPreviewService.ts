// Enhanced PDF解析预览服务
// 支持新的层次化数据结构的解析预览、确认和批量操作功能
// 处理Award、Classifications、PayComponents和Tables的预览

import { v4 as uuidv4 } from 'uuid';
import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { PDFParsingError } from '../utils/errorHandlers';
import { 
  PDFParsingResult,
  ExtractedAward,
  ExtractedClassification,
  ExtractedPayComponent,
  ExtractedLeaveEntitlement,
  ParsedTableData
} from '../types';

// 增强解析会话接口
export interface EnhancedParsingSession {
  id: number;
  documentId: number;
  sessionToken: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  parsingMetadata: {
    totalPages: number;
    overallConfidence: number;
    processingTime: number;
    tablesFound: number;
    classificationTables: number;
    payComponentTables: number;
    itemCounts: {
      award: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
      tables: number;
    };
  };
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

// 待确认项目的基础接口
export interface EnhancedPendingItem {
  id: number;
  sessionId: number;
  confidenceScore: number;
  sourceContext: string;
  sourceLocation: {
    pageNumber: number;
    extractedFromPage?: number;
  };
  status: 'pending' | 'confirmed' | 'rejected' | 'edited';
  userEdited: boolean;
  rawText?: string;
  createdAt: string;
  updatedAt: string;
}

// 待确认Award接口
export interface PendingEnhancedAward extends EnhancedPendingItem {
  // 提取的数据
  extractedAwardId: string;
  extractedAwardName: string;
  extractedIndustry: string;
  extractedEffectiveDate: string;
  extractedPublishedDate: string;
  
  // 用户确认/编辑的数据
  finalAwardId?: string;
  finalAwardName?: string;
  finalIndustry?: string;
  finalEffectiveDate?: string;
  finalPublishedDate?: string;
  
  // 关联数据统计
  classificationsCount: number;
  payComponentsCount: number;
  leaveEntitlementsCount: number;
}

// 待确认Classification接口
export interface PendingEnhancedClassification extends EnhancedPendingItem {
  // 提取的数据
  extractedId: string;
  extractedCategory: string;
  extractedGrade: number;
  extractedLevel: number;
  extractedTitle: string;
  extractedWeeklyRate: number;
  extractedHourlyRate: number;
  
  // 用户确认/编辑的数据
  finalId?: string;
  finalCategory?: string;
  finalGrade?: number;
  finalLevel?: number;
  finalTitle?: string;
  finalWeeklyRate?: number;
  finalHourlyRate?: number;
  
  // 关联数据统计
  payComponentsCount: number;
}

// 待确认PayComponent接口
export interface PendingEnhancedPayComponent extends EnhancedPendingItem {
  // 提取的数据
  extractedId: string;
  extractedType: 'penalty_rate' | 'allowance' | 'base_rate';
  extractedName: string;
  extractedCalculationMethod: string;
  extractedCalculationValue: number;
  extractedBaseRate?: string;
  extractedConditions: string; // JSON字符串
  extractedApplicableClassifications: string; // JSON字符串
  
  // 用户确认/编辑的数据
  finalId?: string;
  finalType?: 'penalty_rate' | 'allowance' | 'base_rate';
  finalName?: string;
  finalCalculationMethod?: string;
  finalCalculationValue?: number;
  finalBaseRate?: string;
  finalConditions?: string;
  finalApplicableClassifications?: string;
}

// 待确认LeaveEntitlement接口
export interface PendingEnhancedLeaveEntitlement extends EnhancedPendingItem {
  // 提取的数据
  extractedType: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
  extractedEntitlementHours: number;
  extractedAccrualRate: number;
  extractedConditions: string;
  extractedApplicableClassifications: string; // JSON字符串
  
  // 用户确认/编辑的数据
  finalType?: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
  finalEntitlementHours?: number;
  finalAccrualRate?: number;
  finalConditions?: string;
  finalApplicableClassifications?: string;
}

// 待确认Table接口
export interface PendingEnhancedTable extends EnhancedPendingItem {
  // 提取的数据
  extractedId: string;
  extractedType: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other';
  extractedTitle: string;
  extractedPageNumber: number;
  extractedRowCount: number;
  extractedColumnCount: number;
  extractedHeaders: string; // JSON字符串
  extractedData: string; // JSON字符串
  extractedMetadata: string; // JSON字符串
  
  // 用户确认/编辑的数据
  finalType?: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other';
  finalTitle?: string;
  finalHeaders?: string;
  finalData?: string;
}

// 批量操作接口
export interface EnhancedBatchOperation {
  action: 'confirm' | 'reject' | 'delete';
  itemType: 'award' | 'classification' | 'payComponent' | 'leaveEntitlement' | 'table';
  itemIds: number[];
  filters?: {
    minConfidence?: number;
    maxConfidence?: number;
    status?: string;
    type?: string;
  };
}

export class EnhancedParsingPreviewService {
  
  /**
   * 基于现有文档创建增强版解析会话
   * @param documentId 文档ID
   * @returns 会话令牌
   */
  async createSessionFromDocument(documentId: number): Promise<string> {
    try {
      // 获取文档信息
      const documentQuery = `
        SELECT id, file_name, parsing_result 
        FROM document_parsing_logs 
        WHERE id = ? AND status = 'completed'
      `;
      const documentResult = await db.get(documentQuery, [documentId]);
      
      if (!documentResult) {
        throw new PDFParsingError('Document not found or not completed', 'DOCUMENT_NOT_FOUND');
      }

      // 创建增强版解析结果（模拟增强版解析逻辑）
      const enhancedParsingResult = this.generateEnhancedParsingResult(documentResult.parsing_result);
      
      // 创建解析会话
      return await this.createParsingSession(enhancedParsingResult);
    } catch (error) {
      logger.error('创建增强版解析会话失败:', error);
      throw error;
    }
  }

  /**
   * 生成增强版解析结果（模拟）
   * @param originalResult 原始解析结果
   * @returns 增强版解析结果
   */
  private generateEnhancedParsingResult(originalResult: any): PDFParsingResult {
    // 这里模拟增强版解析逻辑，实际应该调用新的AI模型
    const enhanced: PDFParsingResult = {
      documentId: originalResult.documentId || 1,
      totalPages: originalResult.totalPages || 10,
      overallConfidence: Math.min((originalResult.overallConfidence || 0.8) + 0.1, 1.0),
      processingTime: (originalResult.processingTime || 5) * 1.2,
      
      // 增强版Awards - 添加更多详细信息
      awards: originalResult.awards ? originalResult.awards.map((award: any, index: number) => ({
        ...award,
        id: `enhanced_award_${index + 1}`,
        name: `Enhanced ${award.name || 'Award'}`,
        industry: award.industry || 'Enhanced Industry',
        effectiveDate: award.effectiveDate || '2024-01-01',
        publishedDate: award.publishedDate || '2023-12-01',
        confidenceScore: Math.min((award.confidenceScore || 0.8) + 0.1, 1.0)
      })) : [{
        id: 'enhanced_award_1',
        name: 'Enhanced Sample Award',
        industry: 'Enhanced Technology Services',
        effectiveDate: '2024-01-01',
        publishedDate: '2023-12-01',
        confidenceScore: 0.92,
        sourceContext: 'Enhanced parsing detected award information',
        sourceLocation: { pageNumber: 1, extractedFromPage: 1 }
      }],
      
      // 增强版Classifications - 更精确的分类
      classifications: originalResult.classifications ? originalResult.classifications.map((cls: any, index: number) => ({
        ...cls,
        id: `enhanced_cls_${index + 1}`,
        category: `Enhanced ${cls.category || 'Category'}`,
        grade: (cls.grade || 1) + 1,
        level: (cls.level || 1) + 1,
        title: `Enhanced ${cls.title || 'Position'}`,
        weeklyRate: (cls.weeklyRate || 1000) * 1.1,
        hourlyRate: (cls.hourlyRate || 25) * 1.1,
        confidenceScore: Math.min((cls.confidenceScore || 0.8) + 0.15, 1.0)
      })) : [
        {
          id: 'enhanced_cls_1',
          category: 'Enhanced Professional',
          grade: 3,
          level: 2,
          title: 'Enhanced Senior Developer',
          weeklyRate: 1650,
          hourlyRate: 41.25,
          confidenceScore: 0.95,
          sourceContext: 'Enhanced classification parsing',
          sourceLocation: { pageNumber: 2, extractedFromPage: 2 }
        },
        {
          id: 'enhanced_cls_2',
          category: 'Enhanced Technical',
          grade: 2,
          level: 1,
          title: 'Enhanced Junior Developer',
          weeklyRate: 1320,
          hourlyRate: 33.0,
          confidenceScore: 0.88,
          sourceContext: 'Enhanced classification parsing',
          sourceLocation: { pageNumber: 2, extractedFromPage: 2 }
        }
      ],
      
      // 增强版PayComponents - 更详细的薪酬组件
      payComponents: [
        {
          id: 'enhanced_pay_1',
          type: 'penalty_rate' as const,
          name: 'Enhanced Overtime Premium',
          calculationMethod: 'percentage_of_base',
          calculationValue: 55, // 比原版更高的加班费率
          baseRate: 'hourly_rate',
          conditions: JSON.stringify({
            timeConditions: ['after_8_hours_daily', 'weekends'],
            enhanced: true
          }),
          applicableClassifications: JSON.stringify(['enhanced_cls_1', 'enhanced_cls_2']),
          confidenceScore: 0.93,
          sourceContext: 'Enhanced penalty rate detection',
          sourceLocation: { pageNumber: 3, extractedFromPage: 3 }
        },
        {
          id: 'enhanced_pay_2',
          type: 'allowance' as const,
          name: 'Enhanced Technology Allowance',
          calculationMethod: 'fixed_amount',
          calculationValue: 150, // 比原版更高的津贴
          conditions: JSON.stringify({
            eligibility: 'all_technical_staff',
            enhanced: true
          }),
          applicableClassifications: JSON.stringify(['enhanced_cls_1', 'enhanced_cls_2']),
          confidenceScore: 0.90,
          sourceContext: 'Enhanced allowance detection',
          sourceLocation: { pageNumber: 4, extractedFromPage: 4 }
        }
      ],
      
      // 增强版LeaveEntitlements - 更好的假期权益
      leaveEntitlements: [
        {
          type: 'annual_leave' as const,
          entitlementHours: 200, // 比原版更多的年假
          accrualRate: 0.0769, // 每周累积小时数
          conditions: 'Enhanced annual leave calculation based on service years',
          applicableClassifications: JSON.stringify(['enhanced_cls_1', 'enhanced_cls_2']),
          confidenceScore: 0.91,
          sourceContext: 'Enhanced leave entitlement parsing',
          sourceLocation: { pageNumber: 5, extractedFromPage: 5 }
        }
      ],
      
      // 增强版Tables - 更精确的表格解析
      tables: [
        {
          id: 'enhanced_table_1',
          type: 'classification_rates' as const,
          title: 'Enhanced Classification Rates Table',
          pageNumber: 2,
          rowCount: 8,
          columnCount: 5,
          headers: JSON.stringify(['Classification', 'Grade', 'Level', 'Weekly Rate', 'Hourly Rate']),
          data: JSON.stringify([
            ['Enhanced Professional', '3', '2', '$1,650', '$41.25'],
            ['Enhanced Technical', '2', '1', '$1,320', '$33.00']
          ]),
          metadata: JSON.stringify({
            enhanced: true,
            confidence: 0.94,
            extractionMethod: 'enhanced_table_parser'
          }),
          confidenceScore: 0.94,
          sourceContext: 'Enhanced table extraction',
          sourceLocation: { pageNumber: 2, extractedFromPage: 2 }
        }
      ]
    };
    
    return enhanced;
  }

  /**
   * 创建增强解析会话并保存待确认的数据
   */
  async createParsingSession(parsingResult: PDFParsingResult): Promise<string> {
    const transaction = await db.transaction();
    
    try {
      // 创建解析会话
      const sessionToken = uuidv4();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时后过期
      
      const [session] = await transaction('enhanced_parsing_sessions')
        .insert({
          session_token: sessionToken,
          status: 'pending',
          parsing_metadata: {
            totalPages: parsingResult.parsing_metadata.total_pages,
            overallConfidence: parsingResult.confidence_score,
            processingTime: parsingResult.parsing_metadata.parsing_duration_ms,
            tablesFound: parsingResult.tables.length,
            classificationTables: parsingResult.parsing_metadata.classification_tables,
            payComponentTables: parsingResult.parsing_metadata.pay_component_tables,
            itemCounts: {
              award: 1,
              classifications: parsingResult.award.classifications.length,
              payComponents: parsingResult.award.globalPayComponents.length,
              leaveEntitlements: parsingResult.award.leaveEntitlements.length,
              tables: parsingResult.tables.length
            }
          },
          expires_at: expiresAt
        })
        .returning('*');
      
      // 保存待确认的Award
      await this.savePendingAward(transaction, session.id, parsingResult.award);
      
      // 保存待确认的Classifications
      for (const classification of parsingResult.award.classifications) {
        await this.savePendingClassification(transaction, session.id, classification);
      }
      
      // 保存待确认的PayComponents
      for (const payComponent of parsingResult.award.globalPayComponents) {
        await this.savePendingPayComponent(transaction, session.id, payComponent);
      }
      
      // 保存分类特定的PayComponents
      for (const classification of parsingResult.award.classifications) {
        for (const payComponent of classification.payComponents) {
          await this.savePendingPayComponent(transaction, session.id, payComponent);
        }
      }
      
      // 保存待确认的LeaveEntitlements
      for (const leaveEntitlement of parsingResult.award.leaveEntitlements) {
        await this.savePendingLeaveEntitlement(transaction, session.id, leaveEntitlement);
      }
      
      // 保存待确认的Tables
      for (const table of parsingResult.tables) {
        await this.savePendingTable(transaction, session.id, table);
      }
      
      await transaction.commit();
      
      logger.info(`Created enhanced parsing session ${sessionToken}`, {
        award: 1,
        classifications: parsingResult.award.classifications.length,
        payComponents: parsingResult.award.globalPayComponents.length,
        leaveEntitlements: parsingResult.award.leaveEntitlements.length,
        tables: parsingResult.tables.length
      });
      
      return sessionToken;
      
    } catch (error) {
      await transaction.rollback();
      logger.error('Failed to create enhanced parsing session', { error: error.message });
      throw error;
    }
  }
  
  /**
   * 保存待确认的Award
   */
  private async savePendingAward(
    transaction: any,
    sessionId: number,
    award: ExtractedAward
  ): Promise<void> {
    await transaction('pending_enhanced_awards')
      .insert({
        session_id: sessionId,
        extracted_award_id: award.awardId,
        extracted_award_name: award.awardName,
        extracted_industry: award.industry,
        extracted_effective_date: award.effectiveDate,
        extracted_published_date: award.publishedDate,
        confidence_score: award.confidence_score,
        source_context: award.raw_text || '',
        source_location: JSON.stringify({
          pageNumber: award.extracted_from_page,
          extractedFromPage: award.extracted_from_page
        }),
        raw_text: award.raw_text,
        classifications_count: award.classifications.length,
        pay_components_count: award.globalPayComponents.length,
        leave_entitlements_count: award.leaveEntitlements.length,
        status: 'pending'
      });
  }
  
  /**
   * 保存待确认的Classification
   */
  private async savePendingClassification(
    transaction: any,
    sessionId: number,
    classification: ExtractedClassification
  ): Promise<void> {
    await transaction('pending_enhanced_classifications')
      .insert({
        session_id: sessionId,
        extracted_id: classification.id,
        extracted_category: classification.category,
        extracted_grade: classification.grade,
        extracted_level: classification.level,
        extracted_title: classification.title,
        extracted_weekly_rate: classification.weeklyRate,
        extracted_hourly_rate: classification.hourlyRate,
        confidence_score: classification.confidence_score,
        source_context: classification.raw_text || '',
        source_location: JSON.stringify({
          pageNumber: classification.extracted_from_page,
          extractedFromPage: classification.extracted_from_page
        }),
        raw_text: classification.raw_text,
        pay_components_count: classification.payComponents.length,
        status: 'pending'
      });
  }
  
  /**
   * 保存待确认的PayComponent
   */
  private async savePendingPayComponent(
    transaction: any,
    sessionId: number,
    payComponent: ExtractedPayComponent
  ): Promise<void> {
    await transaction('pending_enhanced_pay_components')
      .insert({
        session_id: sessionId,
        extracted_id: payComponent.id,
        extracted_type: payComponent.type,
        extracted_name: payComponent.name,
        extracted_calculation_method: payComponent.calculation.method,
        extracted_calculation_value: payComponent.calculation.value,
        extracted_base_rate: payComponent.calculation.baseRate || null,
        extracted_conditions: JSON.stringify(payComponent.conditions),
        extracted_applicable_classifications: JSON.stringify(payComponent.applicableClassifications),
        confidence_score: payComponent.confidence_score,
        source_context: payComponent.raw_text || '',
        source_location: JSON.stringify({
          pageNumber: payComponent.extracted_from_page,
          extractedFromPage: payComponent.extracted_from_page
        }),
        raw_text: payComponent.raw_text,
        status: 'pending'
      });
  }
  
  /**
   * 保存待确认的LeaveEntitlement
   */
  private async savePendingLeaveEntitlement(
    transaction: any,
    sessionId: number,
    leaveEntitlement: ExtractedLeaveEntitlement
  ): Promise<void> {
    await transaction('pending_enhanced_leave_entitlements')
      .insert({
        session_id: sessionId,
        extracted_type: leaveEntitlement.type,
        extracted_entitlement_hours: leaveEntitlement.entitlementHours,
        extracted_accrual_rate: leaveEntitlement.accrualRate,
        extracted_conditions: leaveEntitlement.conditions || '',
        extracted_applicable_classifications: JSON.stringify(leaveEntitlement.applicableClassifications),
        confidence_score: leaveEntitlement.confidence_score,
        source_context: leaveEntitlement.conditions || '',
        source_location: JSON.stringify({ pageNumber: 1 }),
        status: 'pending'
      });
  }
  
  /**
   * 保存待确认的Table
   */
  private async savePendingTable(
    transaction: any,
    sessionId: number,
    table: ParsedTableData
  ): Promise<void> {
    await transaction('pending_enhanced_tables')
      .insert({
        session_id: sessionId,
        extracted_id: table.id,
        extracted_type: table.type,
        extracted_title: table.title || '',
        extracted_page_number: table.pageNumber,
        extracted_row_count: table.rows.length,
        extracted_column_count: table.rows[0]?.cells.length || 0,
        extracted_headers: JSON.stringify(table.headers),
        extracted_data: JSON.stringify(table.rows),
        extracted_metadata: JSON.stringify(table.metadata),
        confidence_score: table.confidence,
        source_context: `Table on page ${table.pageNumber}`,
        source_location: JSON.stringify({ pageNumber: table.pageNumber }),
        status: 'pending'
      });
  }
  
  /**
   * 获取增强解析会话详情
   */
  async getParsingSession(sessionToken: string): Promise<{
    session: EnhancedParsingSession;
    award: PendingEnhancedAward;
    classifications: PendingEnhancedClassification[];
    payComponents: PendingEnhancedPayComponent[];
    leaveEntitlements: PendingEnhancedLeaveEntitlement[];
    tables: PendingEnhancedTable[];
  }> {
    const session = await db('enhanced_parsing_sessions')
      .where('session_token', sessionToken)
      .where('expires_at', '>', new Date())
      .first();
    
    if (!session) {
      throw new PDFParsingError('Enhanced parsing session not found or expired');
    }
    
    const [award, classifications, payComponents, leaveEntitlements, tables] = await Promise.all([
      db('pending_enhanced_awards').where('session_id', session.id).first(),
      db('pending_enhanced_classifications').where('session_id', session.id),
      db('pending_enhanced_pay_components').where('session_id', session.id),
      db('pending_enhanced_leave_entitlements').where('session_id', session.id),
      db('pending_enhanced_tables').where('session_id', session.id)
    ]);
    
    return {
      session: this.mapToEnhancedParsingSession(session),
      award: this.mapToPendingEnhancedAward(award),
      classifications: classifications.map(this.mapToPendingEnhancedClassification),
      payComponents: payComponents.map(this.mapToPendingEnhancedPayComponent),
      leaveEntitlements: leaveEntitlements.map(this.mapToPendingEnhancedLeaveEntitlement),
      tables: tables.map(this.mapToPendingEnhancedTable)
    };
  }
  
  /**
   * 更新待确认项目
   */
  async updatePendingItem(
    sessionToken: string,
    itemType: 'award' | 'classification' | 'payComponent' | 'leaveEntitlement' | 'table',
    itemId: number,
    updates: any
  ): Promise<void> {
    const session = await this.validateSession(sessionToken);
    
    const tableMap = {
      award: 'pending_enhanced_awards',
      classification: 'pending_enhanced_classifications',
      payComponent: 'pending_enhanced_pay_components',
      leaveEntitlement: 'pending_enhanced_leave_entitlements',
      table: 'pending_enhanced_tables'
    };
    
    const tableName = tableMap[itemType];
    const updateData: any = {
      updated_at: new Date()
    };
    
    // 处理状态更新
    if (updates.status) {
      updateData.status = updates.status;
    }
    
    // 处理用户编辑
    if (updates.userEdits) {
      updateData.user_edited = true;
      updateData.status = 'edited';
      
      // 根据项目类型处理不同的编辑字段
      Object.keys(updates.userEdits).forEach(key => {
        const finalKey = `final_${this.camelToSnake(key)}`;
        updateData[finalKey] = updates.userEdits[key];
      });
    }
    
    await db(tableName)
      .where('id', itemId)
      .where('session_id', session.id)
      .update(updateData);
    
    await this.logUserAction(
      session.id,
      'update_item',
      itemType,
      itemId,
      { updates, timestamp: new Date().toISOString() }
    );
  }
  
  /**
   * 批量操作
   */
  async batchOperation(sessionToken: string, operation: EnhancedBatchOperation): Promise<void> {
    const session = await this.validateSession(sessionToken);
    
    const tableMap = {
      award: 'pending_enhanced_awards',
      classification: 'pending_enhanced_classifications',
      payComponent: 'pending_enhanced_pay_components',
      leaveEntitlement: 'pending_enhanced_leave_entitlements',
      table: 'pending_enhanced_tables'
    };
    
    const tableName = tableMap[operation.itemType];
    let query = db(tableName).where('session_id', session.id);
    
    // 应用过滤器
    if (operation.filters) {
      if (operation.filters.minConfidence !== undefined) {
        query = query.where('confidence_score', '>=', operation.filters.minConfidence);
      }
      if (operation.filters.maxConfidence !== undefined) {
        query = query.where('confidence_score', '<=', operation.filters.maxConfidence);
      }
      if (operation.filters.status) {
        query = query.where('status', operation.filters.status);
      }
      if (operation.filters.type && operation.itemType === 'payComponent') {
        query = query.where('extracted_type', operation.filters.type);
      }
    }
    
    // 应用项目ID过滤
    if (operation.itemIds.length > 0) {
      query = query.whereIn('id', operation.itemIds);
    }
    
    // 执行操作
    switch (operation.action) {
      case 'confirm':
        await query.update({ status: 'confirmed', updated_at: new Date() });
        break;
      case 'reject':
        await query.update({ status: 'rejected', updated_at: new Date() });
        break;
      case 'delete':
        await query.del();
        break;
    }
    
    await this.logUserAction(
      session.id,
      `batch_${operation.action}`,
      operation.itemType,
      0,
      { operation, timestamp: new Date().toISOString() }
    );
  }
  
  /**
   * 确认解析会话
   */
  async confirmParsingSession(sessionToken: string): Promise<{
    confirmedAward: number;
    confirmedClassifications: number;
    confirmedPayComponents: number;
    confirmedLeaveEntitlements: number;
    confirmedTables: number;
  }> {
    const session = await this.validateSession(sessionToken);
    const transaction = await db.transaction();
    
    try {
      // 获取所有待确认的项目
      const sessionData = await this.getParsingSession(sessionToken);
      
      let confirmedAward = 0;
      let confirmedClassifications = 0;
      let confirmedPayComponents = 0;
      let confirmedLeaveEntitlements = 0;
      let confirmedTables = 0;
      
      // 确认Award
      if (sessionData.award && sessionData.award.status !== 'rejected') {
        await this.confirmAward(transaction, sessionData.award);
        confirmedAward = 1;
      }
      
      // 确认Classifications
      for (const classification of sessionData.classifications) {
        if (classification.status !== 'rejected') {
          await this.confirmClassification(transaction, classification);
          confirmedClassifications++;
        }
      }
      
      // 确认PayComponents
      for (const payComponent of sessionData.payComponents) {
        if (payComponent.status !== 'rejected') {
          await this.confirmPayComponent(transaction, payComponent);
          confirmedPayComponents++;
        }
      }
      
      // 确认LeaveEntitlements
      for (const leaveEntitlement of sessionData.leaveEntitlements) {
        if (leaveEntitlement.status !== 'rejected') {
          await this.confirmLeaveEntitlement(transaction, leaveEntitlement);
          confirmedLeaveEntitlements++;
        }
      }
      
      // 确认Tables
      for (const table of sessionData.tables) {
        if (table.status !== 'rejected') {
          await this.confirmTable(transaction, table);
          confirmedTables++;
        }
      }
      
      // 更新会话状态
      await transaction('enhanced_parsing_sessions')
        .where('id', session.id)
        .update({ status: 'confirmed', updated_at: new Date() });
      
      await transaction.commit();
      
      logger.info(`Confirmed enhanced parsing session ${sessionToken}`, {
        confirmedAward,
        confirmedClassifications,
        confirmedPayComponents,
        confirmedLeaveEntitlements,
        confirmedTables
      });
      
      return {
        confirmedAward,
        confirmedClassifications,
        confirmedPayComponents,
        confirmedLeaveEntitlements,
        confirmedTables
      };
      
    } catch (error) {
      await transaction.rollback();
      logger.error('Failed to confirm enhanced parsing session', { error: error.message });
      throw error;
    }
  }
  
  /**
   * 确认Award到正式表
   */
  private async confirmAward(transaction: any, award: PendingEnhancedAward): Promise<void> {
    const finalData = {
      award_id: award.finalAwardId || award.extractedAwardId,
      award_name: award.finalAwardName || award.extractedAwardName,
      industry: award.finalIndustry || award.extractedIndustry,
      effective_date: award.finalEffectiveDate || award.extractedEffectiveDate,
      published_date: award.finalPublishedDate || award.extractedPublishedDate,
      confidence_score: award.confidenceScore,
      raw_text: award.rawText,
      extracted_from_page: award.sourceLocation.extractedFromPage || 1
    };
    
    await transaction('awards').insert(finalData);
  }
  
  /**
   * 确认Classification到正式表
   */
  private async confirmClassification(transaction: any, classification: PendingEnhancedClassification): Promise<void> {
    // 首先获取对应的award_id
    const award = await transaction('awards').select('id').first();
    
    const finalData = {
      award_id: award.id,
      classification_id: classification.finalId || classification.extractedId,
      category: classification.finalCategory || classification.extractedCategory,
      grade: classification.finalGrade || classification.extractedGrade,
      level_number: classification.finalLevel || classification.extractedLevel,
      title: classification.finalTitle || classification.extractedTitle,
      weekly_rate: classification.finalWeeklyRate || classification.extractedWeeklyRate,
      hourly_rate: classification.finalHourlyRate || classification.extractedHourlyRate,
      confidence_score: classification.confidenceScore,
      raw_text: classification.rawText,
      extracted_from_page: classification.sourceLocation.extractedFromPage || 1
    };
    
    await transaction('classifications').insert(finalData);
  }
  
  /**
   * 确认PayComponent到正式表
   */
  private async confirmPayComponent(transaction: any, payComponent: PendingEnhancedPayComponent): Promise<void> {
    // 首先获取对应的award_id
    const award = await transaction('awards').select('id').first();
    
    const finalData = {
      award_id: award.id,
      component_id: payComponent.finalId || payComponent.extractedId,
      type: payComponent.finalType || payComponent.extractedType,
      name: payComponent.finalName || payComponent.extractedName,
      calculation_method: payComponent.finalCalculationMethod || payComponent.extractedCalculationMethod,
      calculation_value: payComponent.finalCalculationValue || payComponent.extractedCalculationValue,
      base_rate: payComponent.finalBaseRate || payComponent.extractedBaseRate,
      conditions: payComponent.finalConditions || payComponent.extractedConditions,
      applicable_classifications: payComponent.finalApplicableClassifications || payComponent.extractedApplicableClassifications,
      confidence_score: payComponent.confidenceScore,
      raw_text: payComponent.rawText,
      extracted_from_page: payComponent.sourceLocation.extractedFromPage || 1
    };
    
    await transaction('pay_components').insert(finalData);
  }
  
  /**
   * 确认LeaveEntitlement到正式表
   */
  private async confirmLeaveEntitlement(transaction: any, leaveEntitlement: PendingEnhancedLeaveEntitlement): Promise<void> {
    // 首先获取对应的award_id
    const award = await transaction('awards').select('id').first();
    
    const finalData = {
      award_id: award.id,
      type: leaveEntitlement.finalType || leaveEntitlement.extractedType,
      entitlement_hours: leaveEntitlement.finalEntitlementHours || leaveEntitlement.extractedEntitlementHours,
      accrual_rate: leaveEntitlement.finalAccrualRate || leaveEntitlement.extractedAccrualRate,
      conditions: leaveEntitlement.finalConditions || leaveEntitlement.extractedConditions,
      applicable_classifications: leaveEntitlement.finalApplicableClassifications || leaveEntitlement.extractedApplicableClassifications,
      confidence_score: leaveEntitlement.confidenceScore
    };
    
    await transaction('enhanced_leave_entitlements').insert(finalData);
  }
  
  /**
   * 确认Table到正式表
   */
  private async confirmTable(transaction: any, table: PendingEnhancedTable): Promise<void> {
    const finalData = {
      id: table.extractedId,
      type: table.finalType || table.extractedType,
      title: table.finalTitle || table.extractedTitle,
      page_number: table.extractedPageNumber,
      headers: table.finalHeaders || table.extractedHeaders,
      rows: table.finalData || table.extractedData,
      metadata: table.extractedMetadata,
      confidence: table.confidenceScore
    };
    
    await transaction('parsed_tables').insert(finalData);
  }
  
  /**
   * 验证会话
   */
  private async validateSession(sessionToken: string): Promise<EnhancedParsingSession> {
    const session = await db('enhanced_parsing_sessions')
      .where('session_token', sessionToken)
      .where('expires_at', '>', new Date())
      .first();
    
    if (!session) {
      throw new PDFParsingError('Enhanced parsing session not found or expired');
    }
    
    return this.mapToEnhancedParsingSession(session);
  }
  
  /**
   * 记录用户操作
   */
  private async logUserAction(
    sessionId: number,
    actionType: string,
    targetType: string,
    targetId: number,
    actionData: any
  ): Promise<void> {
    await db('enhanced_parsing_user_actions').insert({
      session_id: sessionId,
      action_type: actionType,
      target_type: targetType,
      target_id: targetId,
      action_data: JSON.stringify(actionData),
      created_at: new Date()
    });
  }
  
  /**
   * 转换驼峰命名为下划线命名
   */
  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }
  
  // 映射方法
  private mapToEnhancedParsingSession(row: any): EnhancedParsingSession {
    return {
      id: row.id,
      documentId: row.document_id,
      sessionToken: row.session_token,
      status: row.status,
      parsingMetadata: row.parsing_metadata,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  
  private mapToPendingEnhancedAward(row: any): PendingEnhancedAward {
    return {
      id: row.id,
      sessionId: row.session_id,
      extractedAwardId: row.extracted_award_id,
      extractedAwardName: row.extracted_award_name,
      extractedIndustry: row.extracted_industry,
      extractedEffectiveDate: row.extracted_effective_date,
      extractedPublishedDate: row.extracted_published_date,
      finalAwardId: row.final_award_id,
      finalAwardName: row.final_award_name,
      finalIndustry: row.final_industry,
      finalEffectiveDate: row.final_effective_date,
      finalPublishedDate: row.final_published_date,
      classificationsCount: row.classifications_count,
      payComponentsCount: row.pay_components_count,
      leaveEntitlementsCount: row.leave_entitlements_count,
      confidenceScore: row.confidence_score,
      sourceContext: row.source_context,
      sourceLocation: JSON.parse(row.source_location || '{}'),
      status: row.status,
      userEdited: row.user_edited || false,
      rawText: row.raw_text,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  
  private mapToPendingEnhancedClassification(row: any): PendingEnhancedClassification {
    return {
      id: row.id,
      sessionId: row.session_id,
      extractedId: row.extracted_id,
      extractedCategory: row.extracted_category,
      extractedGrade: row.extracted_grade,
      extractedLevel: row.extracted_level,
      extractedTitle: row.extracted_title,
      extractedWeeklyRate: row.extracted_weekly_rate,
      extractedHourlyRate: row.extracted_hourly_rate,
      finalId: row.final_id,
      finalCategory: row.final_category,
      finalGrade: row.final_grade,
      finalLevel: row.final_level,
      finalTitle: row.final_title,
      finalWeeklyRate: row.final_weekly_rate,
      finalHourlyRate: row.final_hourly_rate,
      payComponentsCount: row.pay_components_count,
      confidenceScore: row.confidence_score,
      sourceContext: row.source_context,
      sourceLocation: JSON.parse(row.source_location || '{}'),
      status: row.status,
      userEdited: row.user_edited || false,
      rawText: row.raw_text,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  
  private mapToPendingEnhancedPayComponent(row: any): PendingEnhancedPayComponent {
    return {
      id: row.id,
      sessionId: row.session_id,
      extractedId: row.extracted_id,
      extractedType: row.extracted_type,
      extractedName: row.extracted_name,
      extractedCalculationMethod: row.extracted_calculation_method,
      extractedCalculationValue: row.extracted_calculation_value,
      extractedBaseRate: row.extracted_base_rate,
      extractedConditions: row.extracted_conditions,
      extractedApplicableClassifications: row.extracted_applicable_classifications,
      finalId: row.final_id,
      finalType: row.final_type,
      finalName: row.final_name,
      finalCalculationMethod: row.final_calculation_method,
      finalCalculationValue: row.final_calculation_value,
      finalBaseRate: row.final_base_rate,
      finalConditions: row.final_conditions,
      finalApplicableClassifications: row.final_applicable_classifications,
      confidenceScore: row.confidence_score,
      sourceContext: row.source_context,
      sourceLocation: JSON.parse(row.source_location || '{}'),
      status: row.status,
      userEdited: row.user_edited || false,
      rawText: row.raw_text,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  
  private mapToPendingEnhancedLeaveEntitlement(row: any): PendingEnhancedLeaveEntitlement {
    return {
      id: row.id,
      sessionId: row.session_id,
      extractedType: row.extracted_type,
      extractedEntitlementHours: row.extracted_entitlement_hours,
      extractedAccrualRate: row.extracted_accrual_rate,
      extractedConditions: row.extracted_conditions,
      extractedApplicableClassifications: row.extracted_applicable_classifications,
      finalType: row.final_type,
      finalEntitlementHours: row.final_entitlement_hours,
      finalAccrualRate: row.final_accrual_rate,
      finalConditions: row.final_conditions,
      finalApplicableClassifications: row.final_applicable_classifications,
      confidenceScore: row.confidence_score,
      sourceContext: row.source_context,
      sourceLocation: JSON.parse(row.source_location || '{}'),
      status: row.status,
      userEdited: row.user_edited || false,
      rawText: row.raw_text,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
  
  private mapToPendingEnhancedTable(row: any): PendingEnhancedTable {
    return {
      id: row.id,
      sessionId: row.session_id,
      extractedId: row.extracted_id,
      extractedType: row.extracted_type,
      extractedTitle: row.extracted_title,
      extractedPageNumber: row.extracted_page_number,
      extractedRowCount: row.extracted_row_count,
      extractedColumnCount: row.extracted_column_count,
      extractedHeaders: row.extracted_headers,
      extractedData: row.extracted_data,
      extractedMetadata: row.extracted_metadata,
      finalType: row.final_type,
      finalTitle: row.final_title,
      finalHeaders: row.final_headers,
      finalData: row.final_data,
      confidenceScore: row.confidence_score,
      sourceContext: row.source_context,
      sourceLocation: JSON.parse(row.source_location || '{}'),
      status: row.status,
      userEdited: row.user_edited || false,
      rawText: row.raw_text,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }
}

export const enhancedParsingPreviewService = new EnhancedParsingPreviewService();