// Award Management System - Core Type Definitions
// 基于数据库schema的TypeScript类型定义

export interface Award {
  award_id: string;
  award_name: string;
  industry: string;
  effective_date: Date;
  expiry_date?: Date;
  version: string;
  document_url?: string;
  document_hash?: string;
  status: 'active' | 'inactive' | 'draft';
  minimum_wages?: Record<string, unknown>;
  allowances?: Record<string, unknown>;
  penalty_rates?: Record<string, unknown>;
  leave_entitlements?: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
  created_by?: string;
  updated_by?: string;
}

export interface Classification {
  classification_id: string;
  award_id: string;
  classification_name: string;
  classification_level?: string;
  description?: string;
  base_rate?: number;
  is_junior: boolean;
  junior_percentage?: number;
  created_at: Date;
  updated_at: Date;
}

export interface Rule {
  rule_id: string;
  award_id: string;
  rule_type: 'pay_calculation' | 'leave_accrual' | 'qualification' | 'exception';
  rule_name: string;
  priority: number;
  conditions: Record<string, unknown>;
  actions: Record<string, unknown>;
  effective_date: Date;
  expiry_date?: Date;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface WorkCondition {
  condition_id: string;
  condition_type: 'time_of_day' | 'day_of_week' | 'holiday_type' | 'shift_length' | 'work_location' | 'work_environment';
  condition_name: string;
  description?: string;
  multiplier?: number;
  additional_amount?: number;
  applicable_times?: Record<string, unknown>;
  prerequisites?: Record<string, unknown>;
  created_at: Date;
  updated_at: Date;
}

export interface Employee {
  employee_id: string;
  classification_id?: string;
  award_id?: string;
  employment_type: 'full_time' | 'part_time' | 'casual';
  base_rate: number;
  start_date: Date;
  end_date?: Date;
  department?: string;
  location?: string;
  experience_level: number;
  age?: number;
  qualifications?: Record<string, unknown>;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface LeaveEntitlement {
  entitlement_id: string;
  employee_id: string;
  leave_type: 'annual_leave' | 'sick_leave' | 'personal_carer_leave' | 'long_service_leave' | 'parental_leave';
  entitlement_hours: number;
  accrual_rate: number;
  used_hours: number;
  balance: number;
  accrual_period: string;
  carry_over_limit?: number;
  cash_out_allowed: boolean;
  effective_date: Date;
  expiry_date?: Date;
  created_at: Date;
  updated_at: Date;
}

export interface PayComponent {
  component_id: string;
  component_type: 'base_wage' | 'overtime' | 'penalty_rate' | 'allowance' | 'loading';
  component_name: string;
  calculation_method: 'fixed' | 'hourly_rate' | 'percentage' | 'multiplier';
  rate?: number;
  is_taxable: boolean;
  is_superannuation: boolean;
  priority: number;
  created_at: Date;
  updated_at: Date;
}

// Removed duplicate DocumentParsingLog interface - using the updated version above

export interface AuditLog {
  audit_id: string;
  table_name: string;
  record_id: string;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  old_values?: Record<string, unknown>;
  new_values?: Record<string, unknown>;
  changed_by: string;
  changed_at: Date;
  change_reason?: string;
}

export interface RuleConditionMapping {
  mapping_id: string;
  rule_id: string;
  condition_id: string;
  created_at: Date;
}

// API Request/Response Types
export interface CreateAwardRequest {
  award_id: string;
  award_name: string;
  industry: string;
  effective_date: string;
  expiry_date?: string;
  version: string;
  document_url?: string;
  minimum_wages?: Record<string, unknown>;
  allowances?: Record<string, unknown>;
  penalty_rates?: Record<string, unknown>;
  leave_entitlements?: Record<string, unknown>;
}

export interface UpdateAwardRequest extends Partial<CreateAwardRequest> {
  updated_by?: string;
}

export interface AwardResponse extends Award {
  classifications?: Classification[];
  rules?: Rule[];
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// PDF Parsing Types - 用于PDF解析过程中的临时数据结构

// 工作条件接口
export interface WorkConditionDef {
  type: 'time_based' | 'day_based' | 'shift_based' | 'duration_based';
  name: string;
  description: string;
  timeRange?: { start: string; end: string };
  dayType?: 'weekday' | 'saturday' | 'sunday' | 'public_holiday';
  shiftType?: 'evening' | 'night' | 'continuous_night';
  durationCondition?: { operator: '>' | '<' | '>='; value: number; unit: 'hours' | 'weeks' };
}

// 薪酬组成接口
export interface ExtractedPayComponent {
  id: string;
  type: 'base_rate' | 'penalty_rate' | 'allowance' | 'overtime';
  name: string;
  conditions: WorkConditionDef[];
  calculation: {
    method: 'multiplier' | 'fixed_amount' | 'percentage';
    value: number;
    baseRate?: 'hourly' | 'weekly';
  };
  applicableClassifications: string[];
  confidence_score: number;
  extracted_from_page?: number;
  raw_text?: string;
}

// 分类接口 - 更详细的结构
export interface ExtractedClassification {
  id: string;
  category: string; // 'health_worker', 'administrative'
  grade: number;
  level: number;
  title: string;
  weeklyRate: number;
  hourlyRate: number;
  payComponents: ExtractedPayComponent[];
  confidence_score: number;
  extracted_from_page?: number;
  raw_text?: string;
}

// Award接口 - 完整的Award结构
export interface ExtractedAward {
  awardId: string; // MA000115
  awardName: string;
  industry: string;
  effectiveDate: string;
  publishedDate: string;
  classifications: ExtractedClassification[];
  globalPayComponents: ExtractedPayComponent[]; // 适用于所有分类的组成
  leaveEntitlements: ExtractedLeaveEntitlement[];
  confidence_score: number;
  extracted_from_page?: number;
  raw_text?: string;
}

// 休假权利接口
export interface ExtractedLeaveEntitlement {
  type: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
  entitlementHours: number;
  accrualRate: number;
  conditions?: string;
  applicableClassifications: string[];
  confidence_score: number;
}

// 保持向后兼容的ExtractedRule接口
export interface ExtractedRule {
  rule_type: 'overtime' | 'penalty' | 'allowance' | 'leave' | 'general';
  rule_name: string;
  description?: string;
  rate?: number;
  multiplier?: number;
  conditions?: string;
  context?: string;
  confidence_score: number;
  extracted_from_page?: number;
  raw_text?: string;
}

export interface PDFParsingResult {
  award: ExtractedAward; // 单个Award而非数组
  tables: ParsedTableData[]; // 解析的表格数据
  confidence_score: number;
  parsing_metadata: {
    total_pages: number;
    processed_pages: number;
    parsing_duration_ms: number;
    extraction_patterns_used: string[];
    tables_found: number;
    classification_tables: number;
    pay_component_tables: number;
  };
  errors?: string[];
  warnings?: string[];
}

export interface ParsedTableData {
  id: string;
  type: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'conditions' | 'other';
  title?: string;
  headers: string[];
  rows: TableRow[];
  pageNumber: number;
  confidence: number;
  metadata: {
    rowCount: number;
    columnCount: number;
    hasNestedHeaders: boolean;
    containsRates: boolean;
    containsConditions: boolean;
  };
}

export interface TableRow {
  cells: TableCell[];
  rowType?: 'header' | 'data' | 'subheader' | 'total';
  classification?: string; // 如果这行属于特定分类
}

export interface TableCell {
  value: string;
  type: 'text' | 'number' | 'currency' | 'percentage' | 'date';
  parsedValue?: number | Date;
  colspan?: number;
  rowspan?: number;
  isHeader?: boolean;
}

export interface DocumentParsingLog {
  id: number;
  filename: string;
  file_name: string; // Alias for filename to match frontend usage
  original_filename: string;
  file_path: string;
  file_size: number;
  file_hash: string;
  mime_type: string;
  title?: string;
  description?: string;
  award_id?: number;
  status: 'uploaded' | 'parsing' | 'processing' | 'completed' | 'failed';
  parsing_status?: 'uploaded' | 'parsing' | 'processing' | 'completed' | 'failed'; // Alias for status
  progress?: number; // Parsing progress percentage (0-100)
  uploaded_at: string;
  parsing_started_at?: Date;
  parsed_at?: Date;
  parsing_result?: Record<string, unknown>;
  parsing_error?: string; // Alias for error_message
  error_message?: string;
  awards_extracted?: number; // Number of awards extracted
  rules_extracted?: number; // Number of rules extracted
  processing_time?: number; // Processing time in seconds
  created_at: Date;
  updated_at: Date;
  created_by?: string;
}

// Rule Engine Types
export interface RuleCondition {
  field: string;
  operator: '=' | '!=' | '>' | '<' | '>=' | '<=' | 'in' | 'not_in' | 'between' | 'contains';
  value: unknown;
  logical_operator?: 'AND' | 'OR';
}

export interface RuleAction {
  action_type: 'calculate_pay' | 'apply_multiplier' | 'add_allowance' | 'accrue_leave';
  parameters: Record<string, unknown>;
}

export interface WorkContext {
  employee_id: string;
  work_date: Date;
  start_time: string;
  end_time: string;
  hours_worked: number;
  location?: string;
  department?: string;
  shift_type?: string;
  is_public_holiday: boolean;
  day_of_week: string;
  additional_context?: Record<string, unknown>;
}

export interface AppliedRule {
  rule: Rule;
  context: WorkContext;
  condition_matches: ConditionMatch[];
  calculated_amount: number;
  applied_at: Date;
}

export interface ConditionMatch {
  condition: RuleCondition;
  context_value: unknown;
  is_match: boolean;
  match_confidence: number;
}

// Database Query Types
export interface QueryOptions {
  page?: number;
  limit?: number;
  sort_by?: string;
  sort_order?: 'ASC' | 'DESC';
  filters?: Record<string, unknown>;
}

export interface DatabaseConnection {
  query: (sql: string, params?: unknown[]) => Promise<unknown[]>;
  transaction: <T>(callback: (trx: DatabaseConnection) => Promise<T>) => Promise<T>;
}

// Error Types
export class ValidationError extends Error {
  constructor(message: string, public field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class PDFParsingError extends Error {
  constructor(message: string, public details?: Record<string, unknown>) {
    super(message);
    this.name = 'PDFParsingError';
  }
}