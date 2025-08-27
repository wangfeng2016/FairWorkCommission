// Payroll Rule Engine Service
// 薪酬规则引擎服务，用于处理复杂的薪酬计算逻辑
// 支持基于条件的薪酬计算，包括罚金率、津贴和其他薪酬组成

import { logger } from '../utils/logger';
import { 
  ExtractedPayComponent, 
  ExtractedClassification,
  WorkConditionDef,
  Employee,
  WorkContext,
  AppliedRule,
  ConditionMatch
} from '../types';

/**
 * 薪酬计算结果
 */
export interface PayrollCalculationResult {
  employeeId: string;
  classificationId: string;
  basePay: number;
  penalties: PayComponentResult[];
  allowances: PayComponentResult[];
  totalPay: number;
  appliedRules: AppliedRule[];
  calculationDate: string;
  workPeriod: {
    startDate: string;
    endDate: string;
    totalHours: number;
  };
}

/**
 * 薪酬组成计算结果
 */
export interface PayComponentResult {
  componentId: string;
  componentName: string;
  type: 'penalty_rate' | 'allowance' | 'base_rate';
  amount: number;
  calculationMethod: string;
  appliedConditions: ConditionMatch[];
  hoursApplied?: number;
  rateUsed?: number;
}

/**
 * 工作时间段
 */
export interface WorkPeriod {
  date: string;
  startTime: string;
  endTime: string;
  totalHours: number;
  breakHours?: number;
  workType: 'regular' | 'overtime' | 'weekend' | 'holiday';
}

/**
 * 薪酬规则引擎
 */
export class PayrollRuleEngine {
  
  /**
   * 计算员工薪酬
   */
  async calculatePayroll(
    employee: Employee,
    classification: ExtractedClassification,
    payComponents: ExtractedPayComponent[],
    workPeriods: WorkPeriod[],
    workContext: WorkContext
  ): Promise<PayrollCalculationResult> {
    try {
      logger.info(`Calculating payroll for employee ${employee.id}`, {
        classificationId: classification.id,
        workPeriodsCount: workPeriods.length
      });
      
      const appliedRules: AppliedRule[] = [];
      const penalties: PayComponentResult[] = [];
      const allowances: PayComponentResult[] = [];
      
      // 计算基础薪酬
      const totalRegularHours = this.calculateRegularHours(workPeriods);
      const basePay = totalRegularHours * classification.hourlyRate;
      
      // 处理每个薪酬组成
      for (const component of payComponents) {
        // 检查组成是否适用于当前分类
        if (!this.isComponentApplicable(component, classification.id)) {
          continue;
        }
        
        // 评估条件
        const conditionMatches = await this.evaluateConditions(
          component.conditions,
          workPeriods,
          workContext,
          employee
        );
        
        if (conditionMatches.length === 0) {
          continue; // 条件不满足
        }
        
        // 计算薪酬组成金额
        const componentResult = await this.calculatePayComponent(
          component,
          conditionMatches,
          classification,
          workPeriods
        );
        
        if (componentResult.amount > 0) {
          if (component.type === 'penalty_rate') {
            penalties.push(componentResult);
          } else if (component.type === 'allowance') {
            allowances.push(componentResult);
          }
          
          // 记录应用的规则
          appliedRules.push({
            ruleId: component.id,
            ruleName: component.name,
            ruleType: component.type,
            conditions: conditionMatches,
            result: {
              amount: componentResult.amount,
              calculation: componentResult.calculationMethod
            },
            appliedAt: new Date().toISOString()
          });
        }
      }
      
      // 计算总薪酬
      const totalPenalties = penalties.reduce((sum, p) => sum + p.amount, 0);
      const totalAllowances = allowances.reduce((sum, a) => sum + a.amount, 0);
      const totalPay = basePay + totalPenalties + totalAllowances;
      
      const result: PayrollCalculationResult = {
        employeeId: employee.id,
        classificationId: classification.id,
        basePay,
        penalties,
        allowances,
        totalPay,
        appliedRules,
        calculationDate: new Date().toISOString(),
        workPeriod: {
          startDate: workPeriods[0]?.date || '',
          endDate: workPeriods[workPeriods.length - 1]?.date || '',
          totalHours: workPeriods.reduce((sum, wp) => sum + wp.totalHours, 0)
        }
      };
      
      logger.info(`Payroll calculation completed`, {
        employeeId: employee.id,
        totalPay,
        rulesApplied: appliedRules.length
      });
      
      return result;
      
    } catch (error) {
      logger.error('Payroll calculation failed', {
        error: error.message,
        employeeId: employee.id
      });
      throw error;
    }
  }
  
  /**
   * 检查薪酬组成是否适用于指定分类
   */
  private isComponentApplicable(component: ExtractedPayComponent, classificationId: string): boolean {
    // 如果没有指定适用分类，则适用于所有分类
    if (!component.applicableClassifications || component.applicableClassifications.length === 0) {
      return true;
    }
    
    return component.applicableClassifications.includes(classificationId);
  }
  
  /**
   * 评估工作条件
   */
  private async evaluateConditions(
    conditions: WorkConditionDef[],
    workPeriods: WorkPeriod[],
    workContext: WorkContext,
    employee: Employee
  ): Promise<ConditionMatch[]> {
    const matches: ConditionMatch[] = [];
    
    for (const condition of conditions) {
      const match = await this.evaluateSingleCondition(
        condition,
        workPeriods,
        workContext,
        employee
      );
      
      if (match) {
        matches.push(match);
      }
    }
    
    return matches;
  }
  
  /**
   * 评估单个条件
   */
  private async evaluateSingleCondition(
    condition: WorkConditionDef,
    workPeriods: WorkPeriod[],
    workContext: WorkContext,
    employee: Employee
  ): Promise<ConditionMatch | null> {
    switch (condition.type) {
      case 'time_range':
        return this.evaluateTimeRangeCondition(condition, workPeriods);
      
      case 'day_of_week':
        return this.evaluateDayOfWeekCondition(condition, workPeriods);
      
      case 'duration':
        return this.evaluateDurationCondition(condition, workPeriods);
      
      case 'date_range':
        return this.evaluateDateRangeCondition(condition, workPeriods);
      
      case 'employee_attribute':
        return this.evaluateEmployeeAttributeCondition(condition, employee);
      
      default:
        logger.warn(`Unknown condition type: ${condition.type}`);
        return null;
    }
  }
  
  /**
   * 评估时间范围条件
   */
  private evaluateTimeRangeCondition(
    condition: WorkConditionDef,
    workPeriods: WorkPeriod[]
  ): ConditionMatch | null {
    const matchingPeriods = workPeriods.filter(period => {
      const startTime = this.parseTime(period.startTime);
      const endTime = this.parseTime(period.endTime);
      const conditionStart = this.parseTime(condition.startTime!);
      const conditionEnd = this.parseTime(condition.endTime!);
      
      // 检查工作时间是否与条件时间范围重叠
      return this.timeRangesOverlap(
        startTime, endTime,
        conditionStart, conditionEnd
      );
    });
    
    if (matchingPeriods.length === 0) {
      return null;
    }
    
    const totalHours = matchingPeriods.reduce((sum, period) => {
      return sum + this.calculateOverlapHours(
        period,
        condition.startTime!,
        condition.endTime!
      );
    }, 0);
    
    return {
      conditionId: condition.id || `time_range_${Date.now()}`,
      conditionType: 'time_range',
      matched: true,
      matchedValue: `${condition.startTime}-${condition.endTime}`,
      hoursMatched: totalHours,
      periodsMatched: matchingPeriods.length
    };
  }
  
  /**
   * 评估星期几条件
   */
  private evaluateDayOfWeekCondition(
    condition: WorkConditionDef,
    workPeriods: WorkPeriod[]
  ): ConditionMatch | null {
    const targetDays = condition.daysOfWeek || [];
    
    const matchingPeriods = workPeriods.filter(period => {
      const dayOfWeek = new Date(period.date).getDay();
      return targetDays.includes(dayOfWeek);
    });
    
    if (matchingPeriods.length === 0) {
      return null;
    }
    
    const totalHours = matchingPeriods.reduce((sum, period) => sum + period.totalHours, 0);
    
    return {
      conditionId: condition.id || `day_of_week_${Date.now()}`,
      conditionType: 'day_of_week',
      matched: true,
      matchedValue: targetDays.join(','),
      hoursMatched: totalHours,
      periodsMatched: matchingPeriods.length
    };
  }
  
  /**
   * 评估持续时间条件
   */
  private evaluateDurationCondition(
    condition: WorkConditionDef,
    workPeriods: WorkPeriod[]
  ): ConditionMatch | null {
    const totalHours = workPeriods.reduce((sum, period) => sum + period.totalHours, 0);
    
    let matched = false;
    if (condition.minDuration && totalHours >= condition.minDuration) {
      matched = true;
    }
    if (condition.maxDuration && totalHours <= condition.maxDuration) {
      matched = true;
    }
    
    if (!matched) {
      return null;
    }
    
    return {
      conditionId: condition.id || `duration_${Date.now()}`,
      conditionType: 'duration',
      matched: true,
      matchedValue: totalHours.toString(),
      hoursMatched: totalHours,
      periodsMatched: workPeriods.length
    };
  }
  
  /**
   * 评估日期范围条件
   */
  private evaluateDateRangeCondition(
    condition: WorkConditionDef,
    workPeriods: WorkPeriod[]
  ): ConditionMatch | null {
    const startDate = condition.startDate ? new Date(condition.startDate) : null;
    const endDate = condition.endDate ? new Date(condition.endDate) : null;
    
    const matchingPeriods = workPeriods.filter(period => {
      const periodDate = new Date(period.date);
      
      if (startDate && periodDate < startDate) {
        return false;
      }
      if (endDate && periodDate > endDate) {
        return false;
      }
      
      return true;
    });
    
    if (matchingPeriods.length === 0) {
      return null;
    }
    
    const totalHours = matchingPeriods.reduce((sum, period) => sum + period.totalHours, 0);
    
    return {
      conditionId: condition.id || `date_range_${Date.now()}`,
      conditionType: 'date_range',
      matched: true,
      matchedValue: `${condition.startDate || ''}-${condition.endDate || ''}`,
      hoursMatched: totalHours,
      periodsMatched: matchingPeriods.length
    };
  }
  
  /**
   * 评估员工属性条件
   */
  private evaluateEmployeeAttributeCondition(
    condition: WorkConditionDef,
    employee: Employee
  ): ConditionMatch | null {
    // 这里可以根据员工的属性进行条件评估
    // 例如：工作年限、职位等级等
    
    return {
      conditionId: condition.id || `employee_attr_${Date.now()}`,
      conditionType: 'employee_attribute',
      matched: true,
      matchedValue: 'employee_match',
      hoursMatched: 0,
      periodsMatched: 0
    };
  }
  
  /**
   * 计算薪酬组成金额
   */
  private async calculatePayComponent(
    component: ExtractedPayComponent,
    conditionMatches: ConditionMatch[],
    classification: ExtractedClassification,
    workPeriods: WorkPeriod[]
  ): Promise<PayComponentResult> {
    const totalMatchedHours = conditionMatches.reduce((sum, match) => sum + (match.hoursMatched || 0), 0);
    let amount = 0;
    let calculationMethod = '';
    
    switch (component.calculation.method) {
      case 'multiplier':
        const baseRate = component.calculation.baseRate === 'weekly' 
          ? classification.weeklyRate / 38 // 假设标准工作周38小时
          : classification.hourlyRate;
        amount = totalMatchedHours * baseRate * component.calculation.value;
        calculationMethod = `${totalMatchedHours}h × $${baseRate} × ${component.calculation.value}`;
        break;
      
      case 'fixed_amount':
        amount = component.calculation.value;
        calculationMethod = `Fixed amount: $${component.calculation.value}`;
        break;
      
      case 'percentage':
        const basePay = totalMatchedHours * classification.hourlyRate;
        amount = basePay * (component.calculation.value / 100);
        calculationMethod = `${component.calculation.value}% of $${basePay}`;
        break;
      
      case 'hourly_rate':
        amount = totalMatchedHours * component.calculation.value;
        calculationMethod = `${totalMatchedHours}h × $${component.calculation.value}`;
        break;
      
      default:
        logger.warn(`Unknown calculation method: ${component.calculation.method}`);
        break;
    }
    
    return {
      componentId: component.id,
      componentName: component.name,
      type: component.type,
      amount,
      calculationMethod,
      appliedConditions: conditionMatches,
      hoursApplied: totalMatchedHours,
      rateUsed: component.calculation.value
    };
  }
  
  /**
   * 计算常规工作小时数
   */
  private calculateRegularHours(workPeriods: WorkPeriod[]): number {
    return workPeriods
      .filter(period => period.workType === 'regular')
      .reduce((sum, period) => sum + period.totalHours, 0);
  }
  
  /**
   * 解析时间字符串为分钟数
   */
  private parseTime(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 60 + (minutes || 0);
  }
  
  /**
   * 检查两个时间范围是否重叠
   */
  private timeRangesOverlap(
    start1: number, end1: number,
    start2: number, end2: number
  ): boolean {
    return start1 < end2 && start2 < end1;
  }
  
  /**
   * 计算工作时段与条件时间范围的重叠小时数
   */
  private calculateOverlapHours(
    period: WorkPeriod,
    conditionStart: string,
    conditionEnd: string
  ): number {
    const periodStart = this.parseTime(period.startTime);
    const periodEnd = this.parseTime(period.endTime);
    const condStart = this.parseTime(conditionStart);
    const condEnd = this.parseTime(conditionEnd);
    
    const overlapStart = Math.max(periodStart, condStart);
    const overlapEnd = Math.min(periodEnd, condEnd);
    
    if (overlapStart >= overlapEnd) {
      return 0;
    }
    
    return (overlapEnd - overlapStart) / 60; // 转换为小时
  }
  
  /**
   * 验证薪酬计算结果
   */
  async validateCalculationResult(result: PayrollCalculationResult): Promise<boolean> {
    try {
      // 基本验证
      if (result.totalPay < 0) {
        logger.warn('Negative total pay detected', { result });
        return false;
      }
      
      // 验证计算逻辑
      const expectedTotal = result.basePay + 
        result.penalties.reduce((sum, p) => sum + p.amount, 0) +
        result.allowances.reduce((sum, a) => sum + a.amount, 0);
      
      if (Math.abs(result.totalPay - expectedTotal) > 0.01) {
        logger.warn('Total pay calculation mismatch', {
          calculated: result.totalPay,
          expected: expectedTotal
        });
        return false;
      }
      
      return true;
      
    } catch (error) {
      logger.error('Validation failed', { error: error.message });
      return false;
    }
  }
  
  /**
   * 生成薪酬计算报告
   */
  generatePayrollReport(result: PayrollCalculationResult): string {
    const lines: string[] = [];
    
    lines.push(`=== Payroll Calculation Report ===`);
    lines.push(`Employee ID: ${result.employeeId}`);
    lines.push(`Classification: ${result.classificationId}`);
    lines.push(`Calculation Date: ${result.calculationDate}`);
    lines.push(`Work Period: ${result.workPeriod.startDate} to ${result.workPeriod.endDate}`);
    lines.push(`Total Hours: ${result.workPeriod.totalHours}`);
    lines.push('');
    
    lines.push(`Base Pay: $${result.basePay.toFixed(2)}`);
    lines.push('');
    
    if (result.penalties.length > 0) {
      lines.push('Penalty Rates:');
      for (const penalty of result.penalties) {
        lines.push(`  ${penalty.componentName}: $${penalty.amount.toFixed(2)} (${penalty.calculationMethod})`);
      }
      lines.push('');
    }
    
    if (result.allowances.length > 0) {
      lines.push('Allowances:');
      for (const allowance of result.allowances) {
        lines.push(`  ${allowance.componentName}: $${allowance.amount.toFixed(2)} (${allowance.calculationMethod})`);
      }
      lines.push('');
    }
    
    lines.push(`TOTAL PAY: $${result.totalPay.toFixed(2)}`);
    lines.push('');
    
    if (result.appliedRules.length > 0) {
      lines.push('Applied Rules:');
      for (const rule of result.appliedRules) {
        lines.push(`  ${rule.ruleName} (${rule.ruleType}): $${rule.result.amount.toFixed(2)}`);
      }
    }
    
    return lines.join('\n');
  }
}

export const payrollRuleEngine = new PayrollRuleEngine();