// PDF解析预览服务
// 处理解析结果的预览、确认和批量操作功能

import { v4 as uuidv4 } from 'uuid';
import { db } from '../utils/database';
import { logger } from '../utils/logger';
import { PDFParsingError } from '../utils/errorHandlers';
import { pdfParsingService } from './pdfParsingService';

// 解析会话接口
export interface ParsingSession {
  id: number;
  documentId: number;
  sessionToken: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  parsingMetadata: any;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

// 待确认项目的基础接口
export interface PendingItem {
  id: number;
  session_id: number;
  confidence_score: number;
  source_context: string;
  source_location: any;
  status: 'pending' | 'confirmed' | 'rejected' | 'edited';
  user_edited: boolean;
  created_at: string;
  updated_at: string;
}

// 待确认Award接口
export interface PendingAward extends PendingItem {
  extracted_code?: string;
  extracted_title: string;
  extracted_description?: string;
  extracted_industry?: string;
  extracted_effective_date?: Date;
  final_code?: string;
  final_title?: string;
  final_description?: string;
  final_industry?: string;
}

// 待确认Classification接口
export interface PendingClassification extends PendingItem {
  extracted_level: string;
  extracted_title: string;
  extracted_description?: string;
  extracted_wage?: number;
  final_level?: string;
  final_title?: string;
  final_description?: string;
  final_wage?: number;
}

// 待确认Rule接口
export interface PendingRule extends PendingItem {
  extracted_category: string;
  extracted_subcategory?: string;
  extracted_title: string;
  extracted_description: string;
  extracted_conditions?: string;
  extracted_rate?: number;
  extracted_rate_type?: string;
  final_category?: string;
  final_subcategory?: string;
  final_title?: string;
  final_description?: string;
  final_rate?: number;
  final_rate_type?: string;
  final_conditions?: string;
}

// 批量操作接口
export interface BatchOperation {
  action: 'confirm' | 'reject' | 'delete';
  itemType: 'award' | 'classification' | 'rule';
  itemIds: number[];
  filters?: {
    minConfidence?: number;
    maxConfidence?: number;
    status?: string;
  };
}

export class ParsingPreviewService {
  /**
   * 创建解析会话并保存待确认的数据
   */
  async createParsingSession(parsingData: {
    documentId: number;
    extractedAwards: any[];
    extractedRules: any[];
    extractedClassifications: any[];
    confidenceScore: number;
    totalPages: number;
    processingTime: number;
  }, trx?: any): Promise<string> {
    const transaction = trx || await db.transaction();
    
    try {
      // 创建解析会话
      const sessionToken = uuidv4();
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24小时后过期
      
      const [session] = await transaction('parsing_sessions')
        .insert({
          document_id: parsingData.documentId,
          session_token: sessionToken,
          status: 'pending',
          parsing_metadata: {
            totalPages: parsingData.totalPages,
            overallConfidence: parsingData.confidenceScore,
            processingTime: parsingData.processingTime,
            itemCounts: {
              awards: parsingData.extractedAwards.length,
              rules: parsingData.extractedRules.length,
              classifications: parsingData.extractedClassifications.length
            }
          },
          expires_at: expiresAt
        })
        .returning('*');
      
      // 保存待确认的Awards
      for (const award of parsingData.extractedAwards) {
        await transaction('pending_awards')
          .insert({
            session_id: session.id,
            extracted_code: award.code || '',
            extracted_title: award.title || '',
            extracted_description: award.description || '',
            extracted_industry: award.industry || 'General',
            extracted_effective_date: award.effectiveDate || null,
            confidence_score: Math.round((award.confidence || 0.8) * 100) / 100, // 转换为0-1范围
            source_context: `${award.contextBefore || ''}\n\n${award.contextAfter || ''}`.trim(),
            source_location: { pageNumber: award.pageNumber || 1 },
            status: 'pending'
          });
      }
      
      // 保存待确认的Classifications
      for (const classification of parsingData.extractedClassifications) {
        await transaction('pending_classifications')
          .insert({
            session_id: session.id,
            extracted_level: classification.level || '',
            extracted_title: classification.title || '',
            extracted_description: classification.description || '',
            extracted_minimum_wage: classification.minimumWage || null,
            confidence_score: Math.round((classification.confidence || 0.8) * 100) / 100, // 转换为0-1范围
            source_context: `${classification.contextBefore || ''}\n\n${classification.contextAfter || ''}`.trim(),
            source_location: { pageNumber: classification.pageNumber || 1 },
            status: 'pending'
          });
      }
      
      // 保存待确认的Rules
      for (const rule of parsingData.extractedRules) {
        await transaction('pending_rules')
          .insert({
            session_id: session.id,
            extracted_category: rule.category || 'other',
            extracted_subcategory: rule.subcategory || null,
            extracted_title: rule.title || '',
            extracted_description: rule.description || '',
            extracted_rate: rule.rate || null,
            extracted_rate_type: rule.rateType || null,
            extracted_conditions: rule.conditions || null,
            confidence_score: Math.round((rule.confidence || 0.8) * 100) / 100, // 转换为0-1范围
            source_context: `${rule.contextBefore || ''}\n\n${rule.contextAfter || ''}`.trim(),
            source_location: { pageNumber: rule.pageNumber || 1 },
            status: 'pending'
          });
      }
      
      if (!trx) {
        await transaction.commit();
      }
      
      return sessionToken;
    } catch (error) {
      if (!trx) {
        await transaction.rollback();
      }
      throw error;
    }
  }

  /**
   * 创建解析预览会话（旧版本兼容）
   */
  async createParsingSessionLegacy(documentId: number, filePath: string): Promise<{
    sessionToken: string;
    awards: PendingAward[];
    classifications: PendingClassification[];
    rules: PendingRule[];
    metadata: any;
  }> {
    const trx = await db.transaction();
    
    try {
      // 执行PDF解析
      const parsingResult = await pdfParsingService.parsePDFDocument(filePath, documentId);
      
      // 使用新方法创建会话
      const sessionToken = await this.createParsingSession({
        documentId,
        extractedAwards: parsingResult.extractedAwards,
        extractedRules: parsingResult.extractedRules,
        extractedClassifications: parsingResult.extractedClassifications,
        confidenceScore: parsingResult.confidenceScore,
        totalPages: parsingResult.totalPages,
        processingTime: parsingResult.processingTime
      }, trx);
      
      // 获取会话数据
      const sessionData = await this.getParsingSession(sessionToken);
      
      await trx.commit();
      
      logger.info(`Created parsing session ${sessionToken} with ${sessionData.awards.length} awards, ${sessionData.classifications.length} classifications, ${sessionData.rules.length} rules`);
      
      return {
        sessionToken,
        awards: sessionData.awards,
        classifications: sessionData.classifications,
        rules: sessionData.rules,
        metadata: sessionData.session.parsingMetadata
      };
      
    } catch (error) {
      await trx.rollback();
      logger.error('Failed to create parsing session:', error);
      throw new PDFParsingError(`Failed to create parsing session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  /**
   * 获取解析会话详情
   */
  async getParsingSession(sessionToken: string): Promise<{
    session: ParsingSession;
    awards: PendingAward[];
    classifications: PendingClassification[];
    rules: PendingRule[];
  }> {
    const session = await db('parsing_sessions')
      .where('session_token', sessionToken)
      .where('expires_at', '>', new Date())
      .first();
    
    if (!session) {
      throw new PDFParsingError('Parsing session not found or expired');
    }
    
    const [awards, classifications, rules] = await Promise.all([
      db('pending_awards').where('session_id', session.id),
      db('pending_classifications').where('session_id', session.id),
      db('pending_rules').where('session_id', session.id)
    ]);
    
    return {
      session: this.mapToParsingSession(session),
      awards: awards.map(this.mapToPendingAward),
      classifications: classifications.map(this.mapToPendingClassification),
      rules: rules.map(this.mapToPendingRule)
    };
  }
  
  /**
   * 更新待确认项目
   */
  async updatePendingItem(
    sessionToken: string,
    itemType: 'award' | 'classification' | 'rule',
    itemId: number,
    updates: Partial<PendingItem & any>
  ): Promise<void> {
    const session = await this.validateSession(sessionToken);
    
    const tableName = `pending_${itemType}s`;
    const updateData: any = {
      updated_at: new Date()
    };
    
    // 处理状态更新
    if (updates.status) {
      updateData.status = updates.status;
    }
    
    // 处理用户编辑
    if (updates.userEdits) {
      updateData.user_edits = updates.userEdits;
      updateData.status = 'edited';
    }
    
    // 处理具体字段更新
    Object.keys(updates).forEach(key => {
      if (key.startsWith('extracted')) {
        updateData[this.camelToSnake(key)] = updates[key];
      }
    });
    
    await db(tableName)
      .where('id', itemId)
      .where('session_id', session.id)
      .update(updateData);
    
    // 记录用户操作
    await this.logUserAction(session.id, 'edit', itemType, itemId, updates);
  }
  
  /**
   * 批量操作
   */
  async batchOperation(sessionToken: string, operation: BatchOperation): Promise<void> {
    const session = await this.validateSession(sessionToken);
    const tableName = `pending_${operation.itemType}s`;
    
    let query = db(tableName).where('session_id', session.id);
    
    // 应用ID过滤
    if (operation.itemIds.length > 0) {
      query = query.whereIn('id', operation.itemIds);
    }
    
    // 应用置信度过滤
    if (operation.filters?.minConfidence !== undefined) {
      query = query.where('confidence_score', '>=', operation.filters.minConfidence);
    }
    if (operation.filters?.maxConfidence !== undefined) {
      query = query.where('confidence_score', '<=', operation.filters.maxConfidence);
    }
    if (operation.filters?.status) {
      query = query.where('status', operation.filters.status);
    }
    
    // 执行操作
    if (operation.action === 'delete') {
      await query.del();
    } else {
      await query.update({
        status: operation.action === 'confirm' ? 'confirmed' : 'rejected',
        updated_at: new Date()
      });
    }
    
    // 记录批量操作
    await this.logUserAction(session.id, `batch_${operation.action}`, operation.itemType, 0, operation);
  }
  
  /**
   * 根据文档ID获取解析会话
   */
  async getSessionByDocumentId(documentId: number): Promise<{
    session: ParsingSession;
    awards: PendingAward[];
    classifications: PendingClassification[];
    rules: PendingRule[];
  } | null> {
    const session = await db('parsing_sessions')
      .where('document_id', documentId)
      .where('status', 'pending')
      .where('expires_at', '>', new Date())
      .first();
    
    if (!session) {
      return null;
    }
    
    const [awards, classifications, rules] = await Promise.all([
      db('pending_awards').where('session_id', session.id),
      db('pending_classifications').where('session_id', session.id),
      db('pending_rules').where('session_id', session.id)
    ]);
    
    return {
      session: this.mapToParsingSession(session),
      awards: awards.map(this.mapToPendingAward),
      classifications: classifications.map(this.mapToPendingClassification),
      rules: rules.map(this.mapToPendingRule)
    };
  }

  /**
   * 取消解析会话
   */
  async cancelParsingSession(sessionToken: string): Promise<{ sessionToken: string; status: string }> {
    const trx = await db.transaction();
    
    try {
      const session = await this.validateSession(sessionToken);
      
      // 更新会话状态为cancelled
      await trx('parsing_sessions')
        .where('session_token', sessionToken)
        .update({
          status: 'cancelled',
          updated_at: new Date()
        });
      
      await trx.commit();
      
      logger.info(`Parsing session ${sessionToken} cancelled successfully`);
      
      return {
        sessionToken,
        status: 'cancelled'
      };
      
    } catch (error) {
      await trx.rollback();
      logger.error('Failed to cancel parsing session:', error);
      throw error;
    }
  }

  /**
   * 确认解析会话，将确认的项目插入正式表
   */
  async confirmParsingSession(sessionToken: string): Promise<{
    confirmedAwards: number;
    confirmedClassifications: number;
    confirmedRules: number;
  }> {
    const trx = await db.transaction();
    
    try {
      const session = await this.validateSession(sessionToken);
      
      // 获取所有确认的项目
      const confirmedAwards = await trx('pending_awards')
        .where('session_id', session.id)
        .where('status', 'confirmed');
      
      const confirmedClassifications = await trx('pending_classifications')
        .where('session_id', session.id)
        .where('status', 'confirmed');
      
      const confirmedRules = await trx('pending_rules')
        .where('session_id', session.id)
        .where('status', 'confirmed');
      
      // 插入Awards到正式表
      const awardIdMapping: { [key: number]: number } = {};
      for (const award of confirmedAwards) {
        const [insertedAward] = await trx('awards')
          .insert({
            code: award.extracted_code,
            title: award.extracted_title,
            description: award.extracted_description,
            industry: award.extracted_industry,
            effective_date: award.extracted_effective_date,
            status: 'active'
          })
          .returning('*');
        
        awardIdMapping[award.id] = insertedAward.id;
      }
      
      // 插入Classifications到正式表
      for (const classification of confirmedClassifications) {
        const awardId = awardIdMapping[classification.pending_award_id];
        if (awardId) {
          await trx('classifications')
            .insert({
              award_id: awardId,
              level: classification.extracted_level,
              title: classification.extracted_title,
              description: classification.extracted_description,
              minimum_wage: classification.extracted_minimum_wage
            });
        }
      }
      
      // 插入Rules到正式表
      for (const rule of confirmedRules) {
        const awardId = awardIdMapping[rule.pending_award_id];
        if (awardId) {
          await trx('rules')
            .insert({
              award_id: awardId,
              category: rule.extracted_category,
              subcategory: rule.extracted_subcategory,
              title: rule.extracted_title,
              description: rule.extracted_description,
              conditions: rule.extracted_conditions,
              rate: rule.extracted_rate,
              rate_type: rule.extracted_rate_type,
              calculation_method: rule.extracted_calculation_method,
              status: 'active'
            });
        }
      }
      
      // 更新会话状态
      await trx('parsing_sessions')
        .where('id', session.id)
        .update({ status: 'confirmed', updated_at: new Date() });
      
      // 更新document_parsing_log中的hasReviewableSession标志
      await trx('document_parsing_log')
        .where('id', session.documentId)
        .update({
          parsing_result: trx.raw(`
            JSON_SET(
              COALESCE(parsing_result, '{}'),
              '$.hasReviewableSession',
              false
            )
          `),
          updated_at: new Date()
        });
      
      await trx.commit();
      
      logger.info(`Confirmed parsing session ${sessionToken}: ${confirmedAwards.length} awards, ${confirmedClassifications.length} classifications, ${confirmedRules.length} rules`);
      
      return {
        confirmedAwards: confirmedAwards.length,
        confirmedClassifications: confirmedClassifications.length,
        confirmedRules: confirmedRules.length
      };
      
    } catch (error) {
      await trx.rollback();
      logger.error('Failed to confirm parsing session:', error);
      throw new PDFParsingError(`Failed to confirm parsing session: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  // 辅助方法
  private async validateSession(sessionToken: string): Promise<ParsingSession> {
    const session = await db('parsing_sessions')
      .where('session_token', sessionToken)
      .where('expires_at', '>', new Date())
      .first();
    
    if (!session) {
      throw new PDFParsingError('Parsing session not found or expired');
    }
    
    return this.mapToParsingSession(session);
  }
  
  private async logUserAction(
    sessionId: number,
    actionType: string,
    targetType: string,
    targetId: number,
    actionData: any
  ): Promise<void> {
    await db('parsing_user_actions')
      .insert({
        session_id: sessionId,
        action_type: actionType,
        target_type: targetType,
        target_id: targetId,
        action_data: actionData
      });
  }
  
  private extractSourceContext(item: any, parsingResult: any): string {
    // 简化实现：返回项目周围的文本上下文
    return item.sourceContext || 'Context not available';
  }
  
  private camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
  }
  
  // 映射方法
  private mapToParsingSession(row: any): ParsingSession {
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
  
  private mapToPendingAward(row: any): PendingAward {
    return {
      id: row.id,
      session_id: row.session_id,
      extracted_code: row.extracted_code,
      extracted_title: row.extracted_title,
      extracted_description: row.extracted_description,
      extracted_industry: row.extracted_industry,
      extracted_effective_date: row.extracted_effective_date,
      confidence_score: parseFloat(row.confidence_score),
      source_context: row.source_context,
      source_location: row.source_location,
      status: row.status,
      user_edited: !!row.user_edits,
      final_code: row.final_code,
      final_title: row.final_title,
      final_description: row.final_description,
      final_industry: row.final_industry,
      created_at: row.created_at,
      updated_at: row.updated_at
    };
  }
  
  private mapToPendingClassification(row: any): PendingClassification {
    return {
      id: row.id,
      session_id: row.session_id,
      extracted_level: row.extracted_level,
      extracted_title: row.extracted_title,
      extracted_description: row.extracted_description,
      extracted_wage: row.extracted_minimum_wage ? parseFloat(row.extracted_minimum_wage) : undefined,
      confidence_score: parseFloat(row.confidence_score),
      source_context: row.source_context,
      source_location: row.source_location,
      status: row.status,
      user_edited: !!row.user_edits,
      final_level: row.final_level,
      final_title: row.final_title,
      final_wage: row.final_wage ? parseFloat(row.final_wage) : undefined,
      final_description: row.final_description,
      created_at: row.created_at,
      updated_at: row.updated_at
    };
  }
  
  private mapToPendingRule(row: any): PendingRule {
    return {
      id: row.id,
      session_id: row.session_id,
      extracted_category: row.extracted_category,
      extracted_subcategory: row.extracted_subcategory,
      extracted_title: row.extracted_title,
      extracted_description: row.extracted_description,
      extracted_conditions: row.extracted_conditions,
      extracted_rate: row.extracted_rate ? parseFloat(row.extracted_rate) : undefined,
      extracted_rate_type: row.extracted_rate_type,
      confidence_score: parseFloat(row.confidence_score),
      source_context: row.source_context,
      source_location: row.source_location,
      status: row.status,
      user_edited: !!row.user_edits,
      final_category: row.final_category,
      final_subcategory: row.final_subcategory,
      final_title: row.final_title,
      final_description: row.final_description,
      final_rate: row.final_rate ? parseFloat(row.final_rate) : undefined,
      final_rate_type: row.final_rate_type,
      final_conditions: row.final_conditions,
      created_at: row.created_at,
      updated_at: row.updated_at
    };
  }
}

export const parsingPreviewService = new ParsingPreviewService();