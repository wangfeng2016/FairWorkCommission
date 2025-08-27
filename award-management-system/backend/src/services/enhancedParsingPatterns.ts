// Enhanced Parsing Patterns
// 支持表格结构解析和条件识别的增强解析模式

import { WorkConditionDef, TableCell, TableRow, ParsedTableData } from '../types';

// 增强的解析模式
export const ENHANCED_PARSING_PATTERNS = {
  // Award基本信息模式
  award: {
    // 官方Award ID (如 MA000115)
    officialId: /(?:Modern\s+Award|MA)\s*(\d{6})/gi,
    
    // Award标题
    title: /^([A-Z][^\n]*(?:Award|Agreement)\s*\d{4})$/gm,
    
    // 行业识别
    industry: {
      health: /(?:health|medical|hospital|nursing|allied\s+health)/gi,
      administrative: /(?:administrative|clerical|office|support)/gi,
      education: /(?:education|school|university|teaching)/gi,
      hospitality: /(?:hospitality|hotel|restaurant|catering)/gi,
      construction: /(?:construction|building|trades)/gi
    },
    
    // 生效日期
    effectiveDate: /(?:effective|commencing|from)\s*(?:date)?:?\s*(\d{1,2}[\s\/\-]\w+[\s\/\-]\d{4}|\d{4}[\s\/\-]\d{1,2}[\s\/\-]\d{1,2})/gi,
    
    // 发布日期
    publishedDate: /(?:published|made|gazetted)\s*(?:on)?:?\s*(\d{1,2}[\s\/\-]\w+[\s\/\-]\d{4})/gi
  },
  
  // 表格识别模式
  tables: {
    // 分类薪酬表格标识
    classificationTable: {
      headers: /(?:classification|level|grade|category).*?(?:weekly|hourly|rate|salary)/gi,
      titlePatterns: [
        /minimum\s+(?:weekly\s+)?rates?\s+of\s+pay/gi,
        /classification\s+(?:and\s+)?(?:weekly\s+)?rates?/gi,
        /pay\s+rates?\s+for\s+(?:health\s+)?workers?/gi,
        /salary\s+(?:and\s+)?classification\s+structure/gi
      ]
    },
    
    // 罚金/津贴表格
    penaltyAllowanceTable: {
      headers: /(?:penalty|allowance|overtime|shift).*?(?:rate|amount|percentage)/gi,
      titlePatterns: [
        /penalty\s+rates?/gi,
        /shift\s+(?:and\s+)?penalty\s+rates?/gi,
        /allowances?/gi,
        /overtime\s+rates?/gi
      ]
    },
    
    // 休假权利表格
    leaveTable: {
      headers: /(?:leave|annual|sick|long\s+service).*?(?:entitlement|hours|weeks)/gi,
      titlePatterns: [
        /leave\s+entitlements?/gi,
        /annual\s+leave/gi,
        /sick\s+leave/gi,
        /long\s+service\s+leave/gi
      ]
    }
  },
  
  // 分类识别模式
  classifications: {
    // 健康工作者分类
    healthWorker: {
      categories: {
        'health_worker': /health\s+worker/gi,
        'administrative': /administrative\s+(?:and\s+)?clerical/gi,
        'support': /support\s+services/gi
      },
      
      // 等级模式 (Grade 1, Grade 2, etc.)
      grade: /grade\s+(\d+)/gi,
      
      // 级别模式 (Level 1, Level 2, etc.)
      level: /level\s+(\d+)/gi,
      
      // 薪酬模式
      weeklyRate: /\$([0-9,]+(?:\.\d{2})?)\s*(?:per\s+week)?/gi,
      hourlyRate: /\$([0-9,]+(?:\.\d{2})?)\s*(?:per\s+hour)?/gi
    }
  },
  
  // 工作条件模式
  workConditions: {
    // 时间基础条件
    timeBased: {
      evening: /evening\s*(?:work|shift)?.*?(\d{1,2}:?\d{0,2}\s*(?:pm|PM))\s*(?:to|-)\s*(\d{1,2}:?\d{0,2}\s*(?:am|AM|pm|PM))/gi,
      night: /night\s*(?:work|shift)?.*?(\d{1,2}:?\d{0,2}\s*(?:pm|PM))\s*(?:to|-)\s*(\d{1,2}:?\d{0,2}\s*(?:am|AM))/gi,
      weekend: /(?:saturday|sunday|weekend)\s*(?:work|shift)?/gi
    },
    
    // 日期基础条件
    dayBased: {
      saturday: /saturday/gi,
      sunday: /sunday/gi,
      publicHoliday: /public\s+holiday/gi,
      weekday: /(?:monday|tuesday|wednesday|thursday|friday|weekday)/gi
    },
    
    // 持续时间条件
    durationBased: {
      overtime: /(?:more\s+than|over|exceeding)\s+(\d+)\s+hours?/gi,
      longService: /(?:more\s+than|over|exceeding)\s+(\d+)\s+(?:years?|weeks?)/gi
    }
  },
  
  // 薪酬组成模式
  payComponents: {
    // 基础薪酬
    baseRate: {
      hourly: /\$([0-9,]+\.\d{2})\s*(?:per\s+hour|hourly)/gi,
      weekly: /\$([0-9,]+\.\d{2})\s*(?:per\s+week|weekly)/gi
    },
    
    // 罚金率
    penaltyRates: {
      evening: /evening.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
      night: /night.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
      saturday: /saturday.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
      sunday: /sunday.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
      publicHoliday: /public\s+holiday.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
      overtime: /overtime.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi
    },
    
    // 津贴
    allowances: {
      meal: /meal\s+allowance.*?\$([0-9,]+\.\d{2})/gi,
      transport: /transport\s+allowance.*?\$([0-9,]+\.\d{2})/gi,
      uniform: /uniform\s+allowance.*?\$([0-9,]+\.\d{2})/gi,
      qualification: /qualification\s+allowance.*?\$([0-9,]+\.\d{2})/gi
    }
  },
  
  // 休假权利模式
  leaveEntitlements: {
    annualLeave: {
      entitlement: /annual\s+leave.*?(\d+)\s*(?:weeks?|hours?)/gi,
      accrual: /accrues?\s+at.*?(\d+(?:\.\d+)?)\s*(?:hours?|days?)\s*per\s*(?:week|month)/gi
    },
    
    sickLeave: {
      entitlement: /(?:sick|personal)\s+leave.*?(\d+)\s*(?:weeks?|hours?|days?)/gi,
      accrual: /accrues?\s+at.*?(\d+(?:\.\d+)?)\s*(?:hours?|days?)\s*per\s*(?:week|month)/gi
    },
    
    longServiceLeave: {
      entitlement: /long\s+service\s+leave.*?(\d+)\s*(?:weeks?|months?)/gi,
      eligibility: /after\s+(\d+)\s*(?:years?|months?)\s*(?:of\s+)?(?:continuous\s+)?(?:service|employment)/gi
    }
  }
};

// 表格解析工具类
export class TableParser {
  /**
   * 识别文本中的表格结构
   */
  static identifyTables(text: string): ParsedTableData[] {
    const tables: ParsedTableData[] = [];
    const lines = text.split('\n');
    let currentTable: ParsedTableData | null = null;
    let tableId = 1;
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      
      // 检查是否是表格标题
      const tableType = this.identifyTableType(line);
      if (tableType) {
        // 如果已有表格在处理，先保存
        if (currentTable && currentTable.rows.length > 0) {
          tables.push(currentTable);
        }
        
        // 开始新表格
        currentTable = {
          id: `table_${tableId++}`,
          type: tableType,
          title: line,
          headers: [],
          rows: [],
          pageNumber: this.estimatePageNumber(i, lines.length),
          confidence: 0.8,
          metadata: {
            rowCount: 0,
            columnCount: 0,
            hasNestedHeaders: false,
            containsRates: false,
            containsConditions: false
          }
        };
        continue;
      }
      
      // 如果当前有表格在处理，尝试解析行
      if (currentTable) {
        const tableRow = this.parseTableRow(line);
        if (tableRow) {
          // 如果是第一行且看起来像表头
          if (currentTable.rows.length === 0 && this.looksLikeHeader(line)) {
            currentTable.headers = tableRow.cells.map(cell => cell.value);
            tableRow.rowType = 'header';
          }
          
          currentTable.rows.push(tableRow);
          
          // 更新元数据
          currentTable.metadata.rowCount = currentTable.rows.length;
          currentTable.metadata.columnCount = Math.max(
            currentTable.metadata.columnCount,
            tableRow.cells.length
          );
          
          if (this.containsRates(line)) {
            currentTable.metadata.containsRates = true;
          }
          
          if (this.containsConditions(line)) {
            currentTable.metadata.containsConditions = true;
          }
        } else if (line === '' || this.looksLikeEndOfTable(line)) {
          // 表格结束
          if (currentTable.rows.length > 0) {
            tables.push(currentTable);
          }
          currentTable = null;
        }
      }
    }
    
    // 处理最后一个表格
    if (currentTable && currentTable.rows.length > 0) {
      tables.push(currentTable);
    }
    
    return tables;
  }
  
  /**
   * 识别表格类型
   */
  private static identifyTableType(line: string): ParsedTableData['type'] | null {
    const lowerLine = line.toLowerCase();
    
    // 检查分类薪酬表格
    for (const pattern of ENHANCED_PARSING_PATTERNS.tables.classificationTable.titlePatterns) {
      if (pattern.test(line)) {
        return 'classification_rates';
      }
    }
    
    // 检查罚金/津贴表格
    for (const pattern of ENHANCED_PARSING_PATTERNS.tables.penaltyAllowanceTable.titlePatterns) {
      if (pattern.test(line)) {
        if (lowerLine.includes('penalty')) return 'penalty_rates';
        if (lowerLine.includes('allowance')) return 'allowances';
      }
    }
    
    // 检查休假表格
    for (const pattern of ENHANCED_PARSING_PATTERNS.tables.leaveTable.titlePatterns) {
      if (pattern.test(line)) {
        return 'leave_entitlements';
      }
    }
    
    return null;
  }
  
  /**
   * 解析表格行
   */
  private static parseTableRow(line: string): TableRow | null {
    // 简单的列分割逻辑 - 可以根据需要增强
    const cells = line.split(/\s{2,}|\t/).filter(cell => cell.trim());
    
    if (cells.length < 2) {
      return null; // 不像表格行
    }
    
    const tableCells: TableCell[] = cells.map(cellValue => {
      const trimmed = cellValue.trim();
      return {
        value: trimmed,
        type: this.detectCellType(trimmed),
        parsedValue: this.parseCellValue(trimmed)
      };
    });
    
    return {
      cells: tableCells,
      rowType: 'data'
    };
  }
  
  /**
   * 检测单元格类型
   */
  private static detectCellType(value: string): TableCell['type'] {
    if (/^\$[0-9,]+\.\d{2}$/.test(value)) return 'currency';
    if (/^\d+(?:\.\d+)?%$/.test(value)) return 'percentage';
    if (/^\d+(?:\.\d+)?$/.test(value)) return 'number';
    if (/^\d{1,2}[\/-]\d{1,2}[\/-]\d{4}$/.test(value)) return 'date';
    return 'text';
  }
  
  /**
   * 解析单元格值
   */
  private static parseCellValue(value: string): number | Date | undefined {
    const type = this.detectCellType(value);
    
    switch (type) {
      case 'currency':
        return parseFloat(value.replace(/[$,]/g, ''));
      case 'percentage':
        return parseFloat(value.replace('%', ''));
      case 'number':
        return parseFloat(value);
      case 'date':
        return new Date(value);
      default:
        return undefined;
    }
  }
  
  /**
   * 检查是否看起来像表头
   */
  private static looksLikeHeader(line: string): boolean {
    const lowerLine = line.toLowerCase();
    const headerKeywords = ['classification', 'level', 'grade', 'rate', 'weekly', 'hourly', 'amount', 'percentage'];
    return headerKeywords.some(keyword => lowerLine.includes(keyword));
  }
  
  /**
   * 检查是否包含薪酬信息
   */
  private static containsRates(line: string): boolean {
    return /\$[0-9,]+\.\d{2}/.test(line) || /\d+(?:\.\d+)?%/.test(line);
  }
  
  /**
   * 检查是否包含条件信息
   */
  private static containsConditions(line: string): boolean {
    const conditionKeywords = ['evening', 'night', 'weekend', 'overtime', 'holiday', 'shift'];
    const lowerLine = line.toLowerCase();
    return conditionKeywords.some(keyword => lowerLine.includes(keyword));
  }
  
  /**
   * 检查是否是表格结束
   */
  private static looksLikeEndOfTable(line: string): boolean {
    // 如果行以数字开头且后面跟着点，可能是新的章节
    return /^\d+\.\s/.test(line);
  }
  
  /**
   * 估算页码
   */
  private static estimatePageNumber(lineIndex: number, totalLines: number): number {
    // 简单估算：假设每页约50行
    return Math.floor(lineIndex / 50) + 1;
  }
}

// 条件解析工具类
export class ConditionParser {
  /**
   * 解析工作条件
   */
  static parseWorkConditions(text: string): WorkConditionDef[] {
    const conditions: WorkConditionDef[] = [];
    
    // 解析时间基础条件
    this.parseTimeBased(text, conditions);
    
    // 解析日期基础条件
    this.parseDayBased(text, conditions);
    
    // 解析持续时间条件
    this.parseDurationBased(text, conditions);
    
    return conditions;
  }
  
  /**
   * 解析时间基础条件
   */
  private static parseTimeBased(text: string, conditions: WorkConditionDef[]): void {
    const patterns = ENHANCED_PARSING_PATTERNS.workConditions.timeBased;
    
    // 解析晚班时间
    let match;
    while ((match = patterns.evening.exec(text)) !== null) {
      conditions.push({
        type: 'time_based',
        name: 'Evening Shift',
        description: `Evening work from ${match[1]} to ${match[2]}`,
        timeRange: { start: match[1], end: match[2] },
        shiftType: 'evening'
      });
    }
    
    // 解析夜班时间
    while ((match = patterns.night.exec(text)) !== null) {
      conditions.push({
        type: 'time_based',
        name: 'Night Shift',
        description: `Night work from ${match[1]} to ${match[2]}`,
        timeRange: { start: match[1], end: match[2] },
        shiftType: 'night'
      });
    }
  }
  
  /**
   * 解析日期基础条件
   */
  private static parseDayBased(text: string, conditions: WorkConditionDef[]): void {
    const patterns = ENHANCED_PARSING_PATTERNS.workConditions.dayBased;
    
    Object.entries(patterns).forEach(([dayType, pattern]) => {
      if (pattern.test(text)) {
        conditions.push({
          type: 'day_based',
          name: `${dayType.charAt(0).toUpperCase() + dayType.slice(1)} Work`,
          description: `Work performed on ${dayType}`,
          dayType: dayType as WorkConditionDef['dayType']
        });
      }
    });
  }
  
  /**
   * 解析持续时间条件
   */
  private static parseDurationBased(text: string, conditions: WorkConditionDef[]): void {
    const patterns = ENHANCED_PARSING_PATTERNS.workConditions.durationBased;
    
    let match;
    while ((match = patterns.overtime.exec(text)) !== null) {
      conditions.push({
        type: 'duration_based',
        name: 'Overtime Hours',
        description: `Work exceeding ${match[1]} hours`,
        durationCondition: {
          operator: '>',
          value: parseInt(match[1]),
          unit: 'hours'
        }
      });
    }
  }
}