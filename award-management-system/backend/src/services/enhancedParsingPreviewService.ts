// Enhanced PDF解析预览服务
// 支持新的层次化数据结构的解析预览、确认和批量操作功能
// 处理Award、Classifications、PayComponents和Tables的预览

import { v4 as uuidv4 } from 'uuid';
import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { PDFParsingError } from '../utils/errorHandlers';
import { notificationService } from './notificationService';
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
  /**
   * 获取或创建解析会话
   * 首先查找现有的有效会话，如果不存在或已过期/确认，则从 pending_ 表重建数据或创建新会话
   */
  async getOrCreateParsingSession(documentId: number): Promise<string> {
    try {
      // 1. 查找现有会话
      const existingSession = await this.getSessionByDocumentId(documentId);
      
      if (existingSession) {
        const now = new Date();
        const expiresAt = new Date(existingSession.expiresAt);
        
        // 如果会话仍然有效且状态为 pending，直接返回
        if (existingSession.status === 'pending' && now < expiresAt) {
          logger.info(`重用现有会话: ${existingSession.sessionToken}`);
          return existingSession.sessionToken;
        }
        
        // 如果会话已过期或已确认，尝试从 pending_ 表重建数据
        if (existingSession.status === 'confirmed' || now >= expiresAt) {
          logger.info(`会话已${existingSession.status === 'confirmed' ? '确认' : '过期'}，尝试重建数据`);
          
          try {
            const reconstructedResult = await this.reconstructParsingResultFromPendingData(existingSession.sessionToken);
            if (reconstructedResult) {
              // 创建新会话使用重建的数据
              const newSessionToken = await this.createParsingSession(reconstructedResult, documentId);
              
              // 发送WebSocket通知
              notificationService.notifyParsingSessionUpdate(newSessionToken, {
                documentId,
                sessionToken: newSessionToken,
                status: 'recreated_from_pending',
                metadata: {
                  awards_found: reconstructedResult.award ? 1 : 0,
                  classifications_found: reconstructedResult.classifications?.length || 0,
                  pay_components_found: reconstructedResult.payComponents?.length || 0,
                  tables_found: reconstructedResult.tables?.length || 0,
                  overall_confidence: reconstructedResult.overallConfidence || 0
                }
              });
              
              return newSessionToken;
            }
          } catch (error) {
            logger.warn('从 pending_ 表重建数据失败，将抛出错误:', error);
            throw new Error(`无法为文档 ${documentId} 重建解析数据，原始解析结果已丢失`);
          }
        }
      }
      
      // 2. 如果没有现有会话，检查是否有原始解析结果可用
      const documentResult = await db('document_parsing_log')
        .select('id', 'filename', 'parsing_result')
        .where({ id: documentId, status: 'completed' })
        .first();

      if (!documentResult) {
        throw new Error(`Document with ID ${documentId} not found or not completed`);
      }

      // 3. 如果 parsing_result 只包含统计信息，无法创建新会话
      if (!documentResult.parsing_result || 
          !documentResult.parsing_result.award || 
          !documentResult.parsing_result.award.classifications) {
        throw new Error(`文档 ${documentId} 的原始解析结果不完整，无法创建新的解析会话`);
      }

      logger.info('使用原始解析结果创建新会话');
      
      // 4. 使用原始解析结果创建新会话
      const sessionToken = await this.createParsingSession(documentResult.parsing_result, documentId);
      
      // 发送WebSocket通知
      notificationService.notifyParsingSessionUpdate(sessionToken, {
        documentId,
        sessionToken,
        status: 'created',
        metadata: {
          awards_found: documentResult.parsing_result.award ? 1 : 0,
          classifications_found: documentResult.parsing_result.classifications?.length || 0,
          pay_components_found: documentResult.parsing_result.payComponents?.length || 0,
          tables_found: documentResult.parsing_result.tables?.length || 0,
          overall_confidence: documentResult.parsing_result.overallConfidence || 0
        }
      });
      
      return sessionToken;
    } catch (error) {
      logger.error('获取或创建增强版解析会话失败:', error);
      throw error;
    }
  }

  /**
   * 从 pending_ 表重建原始解析结果
   * @param sessionToken 会话令牌
   * @returns 重建的解析结果
   */
  private async reconstructParsingResultFromPendingData(sessionToken: string): Promise<any | null> {
    try {
      // 获取会话信息
      const session = await db('enhanced_parsing_sessions')
        .select('*')
        .where({ session_token: sessionToken })
        .first();

      if (!session) {
        return null;
      }

      // 获取 pending_ 表中的数据
      const [award, classifications, payComponents, leaveEntitlements, tables] = await Promise.all([
        db('pending_enhanced_awards')
          .select('*')
          .where({ session_id: session.id })
          .first(),
        db('pending_enhanced_classifications')
          .select('*')
          .where({ session_id: session.id }),
        db('pending_enhanced_pay_components')
          .select('*')
          .where({ session_id: session.id }),
        db('pending_enhanced_leave_entitlements')
          .select('*')
          .where({ session_id: session.id }),
        db('pending_enhanced_tables')
          .select('*')
          .where({ session_id: session.id })
      ]);

      if (!award) {
        logger.warn(`会话 ${sessionToken} 没有找到 award 数据`);
        return null;
      }

      // 重建解析结果结构
      const reconstructedResult = {
        documentId: session.document_id,
        totalPages: session.parsing_metadata?.totalPages || 10,
        overallConfidence: session.parsing_metadata?.overallConfidence || 0.8,
        processingTime: session.parsing_metadata?.processingTime || 5,
        
        // 重建 award 对象
        award: {
          awardId: award.extracted_award_id,
          awardName: award.extracted_award_name,
          industry: award.extracted_industry,
          effectiveDate: award.extracted_effective_date,
          publishedDate: award.extracted_published_date,
          confidence_score: award.confidence_score,
          raw_text: award.raw_text || '',
          extracted_from_page: award.source_location?.pageNumber || 1,
          
          // 重建 classifications
          classifications: classifications.map(cls => ({
            id: cls.extracted_id,
            category: cls.extracted_category,
            grade: cls.extracted_grade,
            level: cls.extracted_level,
            title: cls.extracted_title,
            weeklyRate: cls.extracted_weekly_rate,
            hourlyRate: cls.extracted_hourly_rate,
            confidenceScore: cls.confidence_score,
            sourceContext: cls.source_context,
            sourceLocation: cls.source_location,
            payComponents: [] // 将在下面填充
          })),
          
          // 重建 globalPayComponents
          globalPayComponents: payComponents.map(pc => ({
            id: pc.extracted_id,
            type: pc.extracted_type,
            name: pc.extracted_name,
            calculationMethod: pc.extracted_calculation_method,
            calculationValue: pc.extracted_calculation_value,
            baseRate: pc.extracted_base_rate,
            conditions: pc.extracted_conditions,
            applicableClassifications: pc.extracted_applicable_classifications,
            confidenceScore: pc.confidence_score,
            sourceContext: pc.source_context,
            sourceLocation: pc.source_location
          })),
          
          // 重建 leaveEntitlements
          leaveEntitlements: leaveEntitlements.map(le => ({
            type: le.extracted_type,
            entitlementHours: le.extracted_entitlement_hours,
            accrualRate: le.extracted_accrual_rate,
            conditions: le.extracted_conditions,
            applicableClassifications: le.extracted_applicable_classifications,
            confidenceScore: le.confidence_score,
            sourceContext: le.source_context,
            sourceLocation: le.source_location
          }))
        },
        
        // 重建 tables
        tables: tables.map(table => ({
          id: table.extracted_id,
          type: table.extracted_type,
          title: table.extracted_title,
          pageNumber: table.extracted_page_number,
          rows: JSON.parse(table.extracted_data || '[]'),
          headers: JSON.parse(table.extracted_headers || '[]'),
          metadata: JSON.parse(table.extracted_metadata || '{}'),
          confidence: table.confidence_score,
          confidenceScore: table.confidence_score,
          sourceContext: table.source_context,
          sourceLocation: table.source_location
        }))
      };

      logger.info(`成功从 pending_ 表重建解析结果，包含 ${classifications.length} 个分类，${payComponents.length} 个薪酬组件`);
      return reconstructedResult;
    } catch (error) {
      logger.error('从 pending_ 表重建解析结果失败:', error);
      throw error;
    }
  }



  /**
   * 创建增强解析会话并保存待确认的数据
   */
  async createParsingSession(parsingResult: any, documentId?: number): Promise<string> {
    const transaction = await db.transaction();
    
    try {
      // 创建解析会话
      const sessionToken = uuidv4();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时后过期
      
      const [session] = await transaction('enhanced_parsing_sessions')
        .insert({
          session_token: sessionToken,
          document_id: documentId,
          status: 'pending',
          parsing_metadata: {
            totalPages: parsingResult.totalPages || 10,
            overallConfidence: parsingResult.overallConfidence || 0.8,
            processingTime: parsingResult.processingTime || 5000,
            tablesFound: parsingResult.tables?.length || 0,
            classificationTables: parsingResult.classifications?.length || 0,
            payComponentTables: parsingResult.payComponents?.length || 0,
            itemCounts: {
              award: 1,
              classifications: parsingResult.classifications?.length || 0,
              payComponents: parsingResult.payComponents?.length || 0,
              leaveEntitlements: parsingResult.leaveEntitlements?.length || 0,
              tables: parsingResult.tables?.length || 0
            }
          },
          expires_at: expiresAt
        })
        .returning('*');
      
      // 保存待确认的Awards
      if (parsingResult.award) {
        const award = parsingResult.award;
        await this.savePendingAward(transaction, session.id, award);
        
        // 保存待确认的Classifications
        if (Array.isArray(award.classifications)) {
          for (const classification of award.classifications) {
            await this.savePendingClassification(transaction, session.id, classification);
          }
        }
        
        // 保存待确认的PayComponents
        if (Array.isArray(award.globalPayComponents)) {
          for (const payComponent of award.globalPayComponents) {
            await this.savePendingPayComponent(transaction, session.id, payComponent);
          }
        }
        
        // 保存分类特定的PayComponents
        if (Array.isArray(award.classifications)) {
          for (const classification of award.classifications) {
            if (Array.isArray(classification.payComponents)) {
              for (const payComponent of classification.payComponents) {
                await this.savePendingPayComponent(transaction, session.id, payComponent);
              }
            }
          }
        }
      }
      
      // 保存待确认的LeaveEntitlements
      if (parsingResult.award && Array.isArray(parsingResult.award.leaveEntitlements)) {
        for (const leaveEntitlement of parsingResult.award.leaveEntitlements) {
          await this.savePendingLeaveEntitlement(transaction, session.id, leaveEntitlement);
        }
      }
      
      // 保存待确认的Tables
      for (const table of parsingResult.tables || []) {
        await this.savePendingTable(transaction, session.id, table);
      }
      
      await transaction.commit();
      
      logger.info(`Created enhanced parsing session ${sessionToken}`, {
        awards: parsingResult.award ? 1 : 0,
        classifications: parsingResult.award?.classifications?.length || 0,
        payComponents: parsingResult.award?.globalPayComponents?.length || 0,
        leaveEntitlements: parsingResult.award?.leaveEntitlements?.length || 0,
        tables: parsingResult.tables?.length || 0
      });
      
      return sessionToken;
      
    } catch (error) {
      await transaction.rollback();
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to create enhanced parsing session', { error: errorMessage });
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
    logger.info(`Querying session with token: ${sessionToken}`);
    
    const session = await db('enhanced_parsing_sessions')
      .where('session_token', sessionToken)
      .where('expires_at', '>', new Date())
      .first();
    
    logger.info(`Session query result:`, session ? JSON.stringify(session, null, 2) : 'NULL/UNDEFINED');
    
    if (!session) {
      logger.warn(`Session not found or expired for token: ${sessionToken}`);
      throw new PDFParsingError('Enhanced parsing session not found or expired');
    }
    
    logger.info(`Found session with ID: ${session.id}`);
    
    const [award, classifications, payComponents, leaveEntitlements, tables] = await Promise.all([
      db('pending_enhanced_awards').where('session_id', session.id).first(),
      db('pending_enhanced_classifications').where('session_id', session.id),
      db('pending_enhanced_pay_components').where('session_id', session.id),
      db('pending_enhanced_leave_entitlements').where('session_id', session.id),
      db('pending_enhanced_tables').where('session_id', session.id)
    ]);
    
    // 检查pending表数据完整性
    logger.info(`=== PENDING DATA CHECK FOR SESSION ${session.id} ===`);
    logger.info(`Award data:`, award ? 'FOUND' : '❌ MISSING');
    logger.info(`Classifications count:`, classifications?.length || 0);
    logger.info(`Pay components count:`, payComponents?.length || 0);
    logger.info(`Leave entitlements count:`, leaveEntitlements?.length || 0);
    logger.info(`Tables count:`, tables?.length || 0);
    
    if (!award) {
      logger.error(`🚨 CRITICAL: No award data found for session_id ${session.id}`);
      logger.error(`This will cause mapToPendingEnhancedAward to fail with 'Cannot read properties of undefined'`);
    }
    
    if (!classifications || classifications.length === 0) {
      logger.warn(`⚠️  WARNING: No classifications found for session_id ${session.id}`);
    }
    
    if (!payComponents || payComponents.length === 0) {
      logger.warn(`⚠️  WARNING: No pay components found for session_id ${session.id}`);
    }
    
    if (!leaveEntitlements || leaveEntitlements.length === 0) {
      logger.warn(`⚠️  WARNING: No leave entitlements found for session_id ${session.id}`);
    }
    
    if (!tables || tables.length === 0) {
      logger.warn(`⚠️  WARNING: No tables found for session_id ${session.id}`);
    }
    
    logger.info(`=== END PENDING DATA CHECK ===`);
    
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
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to confirm enhanced parsing session', { error: errorMessage });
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

  /**
   * 根据文档ID查找对应的解析会话
   * @param documentId 文档ID
   * @returns 解析会话信息或null
   */
  async getSessionByDocumentId(documentId: number): Promise<any> {
    try {
      const session = await db('enhanced_parsing_sessions')
        .select('*')
        .where({ document_id: documentId })
        .orderBy('created_at', 'desc')
        .first();

      if (!session) {
        return null;
      }

      return {
        sessionToken: session.session_token,
        documentId: session.document_id,
        status: session.status,
        parsingMetadata: session.parsing_metadata,
        expiresAt: session.expires_at,
        createdAt: session.created_at,
        updatedAt: session.updated_at
      };
    } catch (error) {
      logger.error('查找解析会话失败:', error);
      throw error;
    }
  }
}

export const enhancedParsingPreviewService = new EnhancedParsingPreviewService();