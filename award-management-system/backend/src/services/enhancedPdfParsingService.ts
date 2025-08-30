// Enhanced PDF Parsing Service
// 支持层次化数据结构的增强PDF解析服务
// 按照Award->Classifications->PayComponents的层次结构解析

import * as fs from 'fs';
import * as path from 'path';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const pdf = require('pdf-parse');
import { db } from '../utils/database';
import { logger, logBusinessEvent } from '../utils/logger';
import { enhancedParsingPreviewService } from './enhancedParsingPreviewService';
import { PDFParsingError } from '../utils/errorHandlers';
import { 
  PDFParsingResult, 
  ExtractedAward, 
  ExtractedClassification,
  ExtractedPayComponent,
  ExtractedLeaveEntitlement,
  ParsedTableData,
  WorkConditionDef,
  DocumentParsingLog 
} from '../types';
import { 
  ENHANCED_PARSING_PATTERNS, 
  TableParser, 
  ConditionParser 
} from './enhancedParsingPatterns';

export class EnhancedPDFParsingService {
  /**
   * 解析PDF文档并提取Award信息
   */
  async parsePDFDocument(filePath: string, documentId: number): Promise<PDFParsingResult> {
    try {
      logger.info(`Starting enhanced PDF parsing for document ${documentId}`, { filePath });
      
      // 验证文件存在
      if (!fs.existsSync(filePath)) {
        throw new PDFParsingError('PDF file not found');
      }
      
      const startTime = Date.now();
      
      // 读取并解析PDF
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdf(dataBuffer);
      
      if (!pdfData.text || pdfData.text.trim().length === 0) {
        throw new PDFParsingError('PDF contains no readable text');
      }
      
      logger.info(`PDF parsed successfully: ${pdfData.numpages} pages, ${pdfData.text.length} characters`);
      
      // 第一步：识别和解析表格
      const tables = TableParser.identifyTables(pdfData.text);
      logger.info(`Identified ${tables.length} tables`);
      
      // 第二步：提取Award基本信息
      const award = await this.extractAwardInfo(pdfData.text, tables);
      
      // 第三步：从表格中提取Classifications
      const classifications = await this.extractClassifications(pdfData.text, tables);
      award.classifications = classifications;
      
      // 第四步：提取全局PayComponents（适用于所有分类）
      const globalPayComponents = await this.extractGlobalPayComponents(pdfData.text, tables);
      award.globalPayComponents = globalPayComponents;
      
      // 第五步：为每个Classification提取特定的PayComponents
      await this.extractClassificationSpecificPayComponents(pdfData.text, tables, classifications);
      
      // 第六步：提取休假权利
      const leaveEntitlements = await this.extractLeaveEntitlements(pdfData.text, tables);
      award.leaveEntitlements = leaveEntitlements;
      
      // 计算整体置信度
      const confidenceScore = this.calculateOverallConfidence(award, tables);
      
      const processingTime = Date.now() - startTime;
      
      const result: PDFParsingResult = {
        award,
        tables,
        confidence_score: confidenceScore,
        parsing_metadata: {
          total_pages: pdfData.numpages,
          processed_pages: pdfData.numpages,
          parsing_duration_ms: processingTime,
          extraction_patterns_used: this.getUsedPatterns(),
          tables_found: tables.length,
          classification_tables: tables.filter(t => t.type === 'classification_rates').length,
          pay_component_tables: tables.filter(t => t.type === 'penalty_rates' || t.type === 'allowances').length
        },
        errors: [],
        warnings: []
      };
      
      logger.info(`Enhanced PDF parsing completed in ${processingTime}ms with confidence ${confidenceScore}`);
      
      return result;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Enhanced PDF parsing failed', { error: errorMessage, documentId });
      throw error;
    }
  }
  
  /**
   * 提取Award基本信息
   */
  private async extractAwardInfo(text: string, tables: ParsedTableData[]): Promise<ExtractedAward> {
    const patterns = ENHANCED_PARSING_PATTERNS.award;
    
    // 提取官方Award ID
    const idMatch = patterns.officialId.exec(text);
    const awardId = idMatch ? idMatch[1] : 'UNKNOWN';
    
    // 提取Award标题
    const titleMatch = patterns.title.exec(text);
    const awardName = titleMatch ? titleMatch[1].trim() : 'Unknown Award';
    
    // 确定行业
    const industry = this.determineIndustry(text);
    
    // 提取生效日期
    const effectiveDateMatch = patterns.effectiveDate.exec(text);
    const effectiveDate = effectiveDateMatch ? this.parseDate(effectiveDateMatch[1]) : new Date().toISOString().split('T')[0];
    
    // 提取发布日期
    const publishedDateMatch = patterns.publishedDate.exec(text);
    const publishedDate = publishedDateMatch ? this.parseDate(publishedDateMatch[1]) : effectiveDate;
    
    const award: ExtractedAward = {
      awardId: `MA${awardId.padStart(6, '0')}`,
      awardName,
      industry,
      effectiveDate,
      publishedDate,
      classifications: [], // 将在后续步骤中填充
      globalPayComponents: [], // 将在后续步骤中填充
      leaveEntitlements: [], // 将在后续步骤中填充
      confidence_score: this.calculateAwardConfidence(text),
      extracted_from_page: 1,
      raw_text: text.substring(0, 1000) // 保存前1000个字符作为样本
    };
    
    return award;
  }
  
  /**
   * 从表格中提取Classifications
   */
  private async extractClassifications(text: string, tables: ParsedTableData[]): Promise<ExtractedClassification[]> {
    const classifications: ExtractedClassification[] = [];
    
    // 查找分类薪酬表格
    const classificationTables = tables.filter(table => table.type === 'classification_rates');
    
    for (const table of classificationTables) {
      const tableClassifications = this.parseClassificationTable(table);
      classifications.push(...tableClassifications);
    }
    
    // 如果没有找到表格，尝试从文本中提取
    if (classifications.length === 0) {
      const textClassifications = this.extractClassificationsFromText(text);
      classifications.push(...textClassifications);
    }
    
    return classifications;
  }
  
  /**
   * 解析分类表格
   */
  private parseClassificationTable(table: ParsedTableData): ExtractedClassification[] {
    const classifications: ExtractedClassification[] = [];
    
    // 跳过表头行
    const dataRows = table.rows.filter(row => row.rowType !== 'header');
    
    for (const row of dataRows) {
      const classification = this.parseClassificationRow(row, table.pageNumber);
      if (classification) {
        classifications.push(classification);
      }
    }
    
    return classifications;
  }
  
  /**
   * 解析分类行
   */
  private parseClassificationRow(row: any, pageNumber: number): ExtractedClassification | null {
    const cells = row.cells;
    
    if (cells.length < 3) {
      return null; // 数据不足
    }
    
    // 尝试识别分类信息
    let category = 'unknown';
    let grade = 1;
    let level = 1;
    let title = cells[0].value;
    let weeklyRate = 0;
    let hourlyRate = 0;
    
    // 解析分类标题以提取category, grade, level
    const titleLower = title.toLowerCase();
    if (titleLower.includes('health worker')) {
      category = 'health_worker';
    } else if (titleLower.includes('administrative')) {
      category = 'administrative';
    }
    
    // 提取等级和级别
    const gradeMatch = /grade\s+(\d+)/i.exec(title);
    if (gradeMatch) {
      grade = parseInt(gradeMatch[1]);
    }
    
    const levelMatch = /level\s+(\d+)/i.exec(title);
    if (levelMatch) {
      level = parseInt(levelMatch[1]);
    }
    
    // 查找薪酬信息
    for (const cell of cells) {
      if (cell.type === 'currency' && cell.parsedValue) {
        if (weeklyRate === 0) {
          weeklyRate = cell.parsedValue;
        } else if (hourlyRate === 0) {
          hourlyRate = cell.parsedValue;
        }
      }
    }
    
    // 如果只有一个薪酬值，根据金额大小判断是周薪还是时薪
    if (weeklyRate > 0 && hourlyRate === 0) {
      if (weeklyRate < 100) {
        // 可能是时薪
        hourlyRate = weeklyRate;
        weeklyRate = hourlyRate * 38; // 假设标准工作周38小时
      } else {
        // 可能是周薪
        hourlyRate = weeklyRate / 38;
      }
    }
    
    const classification: ExtractedClassification = {
      id: `${category}_grade${grade}_level${level}`,
      category,
      grade,
      level,
      title,
      weeklyRate,
      hourlyRate,
      payComponents: [], // 将在后续步骤中填充
      confidence_score: this.calculateClassificationConfidence(cells),
      extracted_from_page: pageNumber,
      raw_text: cells.map((c: any) => c.value).join(' | ')
    };
    
    return classification;
  }
  
  /**
   * 从文本中提取分类（备用方法）
   */
  private extractClassificationsFromText(text: string): ExtractedClassification[] {
    const classifications: ExtractedClassification[] = [];
    const patterns = ENHANCED_PARSING_PATTERNS.classifications.healthWorker;
    
    // 这里实现基于正则表达式的文本解析逻辑
    // 作为表格解析的备用方案
    
    return classifications;
  }
  
  /**
   * 提取全局PayComponents
   */
  private async extractGlobalPayComponents(text: string, tables: ParsedTableData[]): Promise<ExtractedPayComponent[]> {
    const payComponents: ExtractedPayComponent[] = [];
    
    // 从罚金率表格中提取
    const penaltyTables = tables.filter(table => table.type === 'penalty_rates');
    for (const table of penaltyTables) {
      const penaltyComponents = this.parsePenaltyRateTable(table);
      payComponents.push(...penaltyComponents);
    }
    
    // 从津贴表格中提取
    const allowanceTables = tables.filter(table => table.type === 'allowances');
    for (const table of allowanceTables) {
      const allowanceComponents = this.parseAllowanceTable(table);
      payComponents.push(...allowanceComponents);
    }
    
    return payComponents;
  }
  
  /**
   * 解析罚金率表格
   */
  private parsePenaltyRateTable(table: ParsedTableData): ExtractedPayComponent[] {
    const components: ExtractedPayComponent[] = [];
    
    const dataRows = table.rows.filter(row => row.rowType !== 'header');
    
    for (const row of dataRows) {
      const component = this.parsePenaltyRateRow(row, table.pageNumber);
      if (component) {
        components.push(component);
      }
    }
    
    return components;
  }
  
  /**
   * 解析罚金率行
   */
  private parsePenaltyRateRow(row: any, pageNumber: number): ExtractedPayComponent | null {
    const cells = row.cells;
    
    if (cells.length < 2) {
      return null;
    }
    
    const conditionText = cells[0].value.toLowerCase();
    let conditionType = 'general';
    let multiplier = 1.0;
    
    // 识别条件类型
    if (conditionText.includes('evening')) {
      conditionType = 'evening';
    } else if (conditionText.includes('night')) {
      conditionType = 'night';
    } else if (conditionText.includes('saturday')) {
      conditionType = 'saturday';
    } else if (conditionText.includes('sunday')) {
      conditionType = 'sunday';
    } else if (conditionText.includes('overtime')) {
      conditionType = 'overtime';
    }
    
    // 查找倍数或百分比
    for (const cell of cells) {
      if (cell.type === 'percentage' && cell.parsedValue) {
        multiplier = 1 + (cell.parsedValue / 100);
        break;
      } else if (cell.type === 'number' && cell.parsedValue && cell.parsedValue > 1) {
        multiplier = cell.parsedValue;
        break;
      }
    }
    
    // 解析工作条件
    const conditions = ConditionParser.parseWorkConditions(cells.map((c: any) => c.value).join(' '));
    
    const component: ExtractedPayComponent = {
      id: `penalty_${conditionType}_${Date.now()}`,
      type: 'penalty_rate',
      name: `${conditionType.charAt(0).toUpperCase() + conditionType.slice(1)} Penalty`,
      conditions,
      calculation: {
        method: 'multiplier',
        value: multiplier,
        baseRate: 'hourly'
      },
      applicableClassifications: [], // 适用于所有分类
      confidence_score: this.calculatePayComponentConfidence(cells),
      extracted_from_page: pageNumber,
      raw_text: cells.map((c: any) => c.value).join(' | ')
    };
    
    return component;
  }
  
  /**
   * 解析津贴表格
   */
  private parseAllowanceTable(table: ParsedTableData): ExtractedPayComponent[] {
    const components: ExtractedPayComponent[] = [];
    
    const dataRows = table.rows.filter(row => row.rowType !== 'header');
    
    for (const row of dataRows) {
      const component = this.parseAllowanceRow(row, table.pageNumber);
      if (component) {
        components.push(component);
      }
    }
    
    return components;
  }
  
  /**
   * 解析津贴行
   */
  private parseAllowanceRow(row: any, pageNumber: number): ExtractedPayComponent | null {
    const cells = row.cells;
    
    if (cells.length < 2) {
      return null;
    }
    
    const allowanceName = cells[0].value;
    let amount = 0;
    
    // 查找金额
    for (const cell of cells) {
      if (cell.type === 'currency' && cell.parsedValue) {
        amount = cell.parsedValue;
        break;
      }
    }
    
    if (amount === 0) {
      return null;
    }
    
    const component: ExtractedPayComponent = {
      id: `allowance_${allowanceName.replace(/\s+/g, '_').toLowerCase()}_${Date.now()}`,
      type: 'allowance',
      name: allowanceName,
      conditions: [], // 津贴通常没有特殊条件
      calculation: {
        method: 'fixed_amount',
        value: amount
      },
      applicableClassifications: [], // 适用于所有分类
      confidence_score: this.calculatePayComponentConfidence(cells),
      extracted_from_page: pageNumber,
      raw_text: cells.map((c: any) => c.value).join(' | ')
    };
    
    return component;
  }
  
  /**
   * 为每个Classification提取特定的PayComponents
   */
  private async extractClassificationSpecificPayComponents(
    text: string, 
    tables: ParsedTableData[], 
    classifications: ExtractedClassification[]
  ): Promise<void> {
    // 这里可以实现特定于分类的薪酬组成提取逻辑
    // 目前大多数PayComponents是全局的，所以这个方法可能为空
    
    for (const classification of classifications) {
      // 为每个分类添加基础薪酬组成
      const baseRateComponent: ExtractedPayComponent = {
        id: `base_rate_${classification.id}`,
        type: 'base_rate',
        name: 'Base Rate',
        conditions: [],
        calculation: {
          method: 'fixed_amount',
          value: classification.hourlyRate,
          baseRate: 'hourly'
        },
        applicableClassifications: [classification.id],
        confidence_score: classification.confidence_score,
        extracted_from_page: classification.extracted_from_page,
        raw_text: `Base rate for ${classification.title}`
      };
      
      classification.payComponents.push(baseRateComponent);
    }
  }
  
  /**
   * 提取休假权利
   */
  private async extractLeaveEntitlements(text: string, tables: ParsedTableData[]): Promise<ExtractedLeaveEntitlement[]> {
    const leaveEntitlements: ExtractedLeaveEntitlement[] = [];
    
    // 从休假表格中提取
    const leaveTables = tables.filter(table => table.type === 'leave_entitlements');
    for (const table of leaveTables) {
      const tableLeaveEntitlements = this.parseLeaveTable(table);
      leaveEntitlements.push(...tableLeaveEntitlements);
    }
    
    // 如果没有找到表格，从文本中提取
    if (leaveEntitlements.length === 0) {
      const textLeaveEntitlements = this.extractLeaveFromText(text);
      leaveEntitlements.push(...textLeaveEntitlements);
    }
    
    return leaveEntitlements;
  }
  
  /**
   * 解析休假表格
   */
  private parseLeaveTable(table: ParsedTableData): ExtractedLeaveEntitlement[] {
    const entitlements: ExtractedLeaveEntitlement[] = [];
    
    const dataRows = table.rows.filter(row => row.rowType !== 'header');
    
    for (const row of dataRows) {
      const entitlement = this.parseLeaveRow(row);
      if (entitlement) {
        entitlements.push(entitlement);
      }
    }
    
    return entitlements;
  }
  
  /**
   * 解析休假行
   */
  private parseLeaveRow(row: any): ExtractedLeaveEntitlement | null {
    const cells = row.cells;
    
    if (cells.length < 2) {
      return null;
    }
    
    const leaveTypeText = cells[0].value.toLowerCase();
    let leaveType: ExtractedLeaveEntitlement['type'] = 'annual_leave';
    
    if (leaveTypeText.includes('sick') || leaveTypeText.includes('personal')) {
      leaveType = 'sick_leave';
    } else if (leaveTypeText.includes('long service')) {
      leaveType = 'long_service_leave';
    } else if (leaveTypeText.includes('parental')) {
      leaveType = 'parental_leave';
    }
    
    let entitlementHours = 0;
    let accrualRate = 0;
    
    // 查找权利小时数和累积率
    for (const cell of cells) {
      if (cell.type === 'number' && cell.parsedValue) {
        if (entitlementHours === 0) {
          entitlementHours = cell.parsedValue;
        } else if (accrualRate === 0) {
          accrualRate = cell.parsedValue;
        }
      }
    }
    
    const entitlement: ExtractedLeaveEntitlement = {
      type: leaveType,
      entitlementHours,
      accrualRate,
      conditions: cells.map((c: any) => c.value).join(' '),
      applicableClassifications: [], // 适用于所有分类
      confidence_score: 0.8
    };
    
    return entitlement;
  }
  
  /**
   * 从文本中提取休假信息（备用方法）
   */
  private extractLeaveFromText(text: string): ExtractedLeaveEntitlement[] {
    const entitlements: ExtractedLeaveEntitlement[] = [];
    
    // 实现基于正则表达式的休假信息提取
    const patterns = ENHANCED_PARSING_PATTERNS.leaveEntitlements;
    
    // 年假
    const annualLeaveMatch = patterns.annualLeave.entitlement.exec(text);
    if (annualLeaveMatch) {
      entitlements.push({
        type: 'annual_leave',
        entitlementHours: parseInt(annualLeaveMatch[1]) * 38, // 假设每周38小时
        accrualRate: 2.92, // 标准年假累积率
        applicableClassifications: [],
        confidence_score: 0.7
      });
    }
    
    return entitlements;
  }
  
  /**
   * 确定行业
   */
  private determineIndustry(text: string): string {
    const lowerText = text.toLowerCase();
    const patterns = ENHANCED_PARSING_PATTERNS.award.industry;
    
    for (const [industry, pattern] of Object.entries(patterns)) {
      if (pattern.test(text)) {
        return industry.charAt(0).toUpperCase() + industry.slice(1);
      }
    }
    
    return 'General';
  }
  
  /**
   * 解析日期
   */
  private parseDate(dateStr: string): string {
    try {
      const date = new Date(dateStr);
      return date.toISOString().split('T')[0];
    } catch {
      return new Date().toISOString().split('T')[0];
    }
  }
  
  /**
   * 计算Award置信度
   */
  private calculateAwardConfidence(text: string): number {
    let confidence = 0.5; // 基础置信度
    
    // 检查关键词
    if (/modern\s+award/gi.test(text)) confidence += 0.2;
    if (/MA\d{6}/gi.test(text)) confidence += 0.2;
    if (/fair\s+work/gi.test(text)) confidence += 0.1;
    
    return Math.min(confidence, 1.0);
  }
  
  /**
   * 计算Classification置信度
   */
  private calculateClassificationConfidence(cells: any[]): number {
    let confidence = 0.5;
    
    // 检查是否有薪酬信息
    const hasCurrency = cells.some(cell => cell.type === 'currency');
    if (hasCurrency) confidence += 0.3;
    
    // 检查是否有等级信息
    const hasLevel = cells.some(cell => /(?:level|grade)\s+\d+/i.test(cell.value));
    if (hasLevel) confidence += 0.2;
    
    return Math.min(confidence, 1.0);
  }
  
  /**
   * 计算PayComponent置信度
   */
  private calculatePayComponentConfidence(cells: any[]): number {
    let confidence = 0.6;
    
    // 检查是否有数值信息
    const hasNumber = cells.some(cell => cell.type === 'number' || cell.type === 'currency' || cell.type === 'percentage');
    if (hasNumber) confidence += 0.3;
    
    return Math.min(confidence, 1.0);
  }
  
  /**
   * 计算整体置信度
   */
  private calculateOverallConfidence(award: ExtractedAward, tables: ParsedTableData[]): number {
    let totalConfidence = award.confidence_score;
    let count = 1;
    
    // 加入分类置信度
    for (const classification of award.classifications) {
      totalConfidence += classification.confidence_score;
      count++;
    }
    
    // 加入表格置信度
    for (const table of tables) {
      totalConfidence += table.confidence;
      count++;
    }
    
    return totalConfidence / count;
  }
  
  /**
   * 获取使用的模式列表
   */
  private getUsedPatterns(): string[] {
    return [
      'enhanced_award_patterns',
      'table_identification',
      'classification_extraction',
      'pay_component_extraction',
      'condition_parsing',
      'leave_entitlement_extraction'
    ];
  }
  
  /**
   * 保存解析结果
   */
  async saveParsingResults(result: PDFParsingResult): Promise<string> {
    try {
      logger.info('Saving enhanced parsing results to database');
      
      // 创建增强版解析会话
      const sessionToken = await enhancedParsingPreviewService.createParsingSession({
        award: result.award,
        tables: result.tables,
        confidence_score: result.confidence_score,
        metadata: result.parsing_metadata
      });
      
      // 记录业务事件
      await logBusinessEvent('pdf_parsing_completed', {
        sessionToken,
        confidence: result.confidence_score,
        tablesFound: result.tables.length,
        classificationsFound: result.award.classifications.length,
        payComponentsFound: result.award.globalPayComponents.length
      });
      
      logger.info('Enhanced parsing results saved successfully', { sessionToken });
      
      return sessionToken;
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('Failed to save enhanced parsing results', { error: errorMessage });
      throw error;
    }
  }
  
  /**
   * 处理解析失败
   */
  async handleParsingFailure(documentId: number, error: Error): Promise<void> {
    try {
      await db('document_parsing_log')
        .where('id', documentId)
        .update({
          status: 'failed',
          error_message: error.message,
          parsed_at: new Date()
        });
      
      await logBusinessEvent('pdf_parsing_failed', {
        documentId,
        error: error.message
      });
      
    } catch (dbError) {
      const dbErrorMessage = dbError instanceof Error ? dbError.message : String(dbError);
      logger.error('Failed to update parsing failure status', { dbError: dbErrorMessage });
    }
  }
}

export const enhancedPdfParsingService = new EnhancedPDFParsingService();