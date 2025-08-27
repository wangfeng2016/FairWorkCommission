// Frontend types for Award Management System
// 遵循Linux之父的设计哲学：清晰的类型定义，与后端保持一致

// ============================================================================
// Core Entity Types (matching backend)
// ============================================================================

export interface Award {
  id: number;
  code: string;
  title: string;
  description?: string;
  industry?: string;
  effective_date?: string;
  expiry_date?: string;
  status: 'active' | 'inactive' | 'draft';
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
  
  // Populated relations
  classifications?: Classification[];
  rules?: Rule[];
  work_conditions?: WorkCondition[];
}

export interface Classification {
  id: number;
  award_id: number;
  level: string;
  title: string;
  description?: string;
  minimum_wage?: number;
  conditions?: Record<string, any>;
  created_at: string;
  updated_at: string;
  
  // Populated relations
  award?: Award;
  employees?: Employee[];
}

export interface Rule {
  id: number;
  award_id: number;
  category: string;
  subcategory?: string;
  title: string;
  description: string;
  conditions?: string;
  rate?: number;
  rate_type?: 'hourly' | 'daily' | 'weekly' | 'percentage' | 'fixed';
  calculation_method?: string;
  effective_date?: string;
  expiry_date?: string;
  status: 'active' | 'inactive' | 'draft';
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
  
  // Populated relations
  award?: Award;
  work_conditions?: WorkCondition[];
}

export interface WorkCondition {
  id: number;
  award_id: number;
  condition_type: string;
  title: string;
  description: string;
  parameters?: Record<string, any>;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  
  // Populated relations
  award?: Award;
  rules?: Rule[];
}

export interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  classification_id?: number;
  hire_date?: string;
  termination_date?: string;
  employment_type?: 'full-time' | 'part-time' | 'casual' | 'contract';
  status: 'active' | 'inactive' | 'terminated';
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
  
  // Populated relations
  classification?: Classification;
  leave_entitlements?: LeaveEntitlement[];
  pay_components?: PayComponent[];
}

export interface LeaveEntitlement {
  id: number;
  employee_id: number;
  leave_type: string;
  entitlement_hours: number;
  used_hours: number;
  balance_hours: number;
  accrual_start_date?: string;
  expiry_date?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  
  // Populated relations
  employee?: Employee;
}

export interface PayComponent {
  id: number;
  employee_id: number;
  rule_id: number;
  component_type: string;
  description?: string;
  rate?: number;
  rate_type?: string;
  hours?: number;
  amount?: number;
  pay_period_start?: string;
  pay_period_end?: string;
  status: 'active' | 'inactive';
  created_at: string;
  updated_at: string;
  
  // Populated relations
  employee?: Employee;
  rule?: Rule;
}

export interface PDFParsingResult {
  awards_found: number;
  rules_extracted: number;
  classifications_found: number;
  confidence_score: number;
  pages_processed: number;
  processing_time_ms: number;
  summary?: string;
}

// ============================================================================
// PDF Parsing Preview Types
// ============================================================================

export interface ParsingSession {
  id: number;
  session_token: string;
  filename: string;
  file_path: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  total_items: number;
  confirmed_items: number;
  created_at: string;
  updated_at: string;
  expires_at: string;
}

export interface PendingAward {
  id: number;
  session_id: number;
  extracted_code: string;
  extracted_title: string;
  extracted_description?: string;
  extracted_industry?: string;
  confidence_score: number;
  source_context: string;
  source_location: { pageNumber: number; [key: string]: any };
  status: 'pending' | 'confirmed' | 'rejected' | 'merged';
  user_edited: boolean;
  final_code?: string;
  final_title?: string;
  final_description?: string;
  final_industry?: string;
  created_at: string;
  updated_at: string;
}

export interface PendingClassification {
  id: number;
  session_id: number;
  extracted_level: string;
  extracted_title: string;
  extracted_wage?: number;
  extracted_description?: string;
  confidence_score: number;
  source_context: string;
  source_location: { pageNumber: number; [key: string]: any };
  status: 'pending' | 'confirmed' | 'rejected' | 'merged';
  user_edited: boolean;
  final_level?: string;
  final_title?: string;
  final_wage?: number;
  final_description?: string;
  created_at: string;
  updated_at: string;
}

export interface PendingRule {
  id: number;
  session_id: number;
  extracted_category: string;
  extracted_subcategory?: string;
  extracted_title: string;
  extracted_description: string;
  extracted_rate?: number;
  extracted_rate_type?: string;
  extracted_conditions?: string;
  confidence_score: number;
  source_context: string;
  source_location: { pageNumber: number; [key: string]: any };
  status: 'pending' | 'confirmed' | 'rejected' | 'merged';
  user_edited: boolean;
  final_category?: string;
  final_subcategory?: string;
  final_title?: string;
  final_description?: string;
  final_rate?: number;
  final_rate_type?: string;
  final_conditions?: string;
  created_at: string;
  updated_at: string;
}

export type PendingItem = PendingAward | PendingClassification | PendingRule;
export type ItemType = 'awards' | 'classifications' | 'rules';
export type ItemStatus = 'pending' | 'confirmed' | 'rejected' | 'merged';

export interface BatchOperation {
  operation: 'confirm' | 'reject' | 'merge';
  item_type: ItemType;
  item_ids: number[];
  merge_target_id?: number;
}

export interface SessionStats {
  total: {
    awards: number;
    classifications: number;
    rules: number;
  };
  byStatus: {
    pending: {
      awards: number;
      classifications: number;
      rules: number;
    };
    confirmed: {
      awards: number;
      classifications: number;
      rules: number;
    };
    rejected: {
      awards: number;
      classifications: number;
      rules: number;
    };
    edited: {
      awards: number;
      classifications: number;
      rules: number;
    };
  };
  confidence: {
    average: {
      awards: number;
      classifications: number;
      rules: number;
    };
    lowConfidence: {
      awards: number;
      classifications: number;
      rules: number;
    };
  };
  metadata?: any;
}

export interface ParsingPreviewFormData {
  extracted_code?: string;
  extracted_title?: string;
  extracted_description?: string;
  extracted_industry?: string;
  extracted_level?: string;
  extracted_wage?: number;
  extracted_category?: string;
  extracted_subcategory?: string;
  extracted_rate?: number;
  extracted_rate_type?: string;
  extracted_conditions?: string;
}

export interface DocumentParsingLog {
  id: number;
  filename: string;
  file_name: string; // Alias for filename to match UI usage
  file_path: string;
  file_size: number;
  mime_type: string;
  title?: string;
  description?: string;
  award_id?: number;
  status: 'uploaded' | 'parsing' | 'processing' | 'completed' | 'failed';
  parsing_status?: 'uploaded' | 'parsing' | 'processing' | 'completed' | 'failed'; // Alias for status
  progress?: number; // Parsing progress percentage (0-100)
  uploaded_at: string;
  parsing_started_at?: string;
  parsed_at?: string;
  parsing_result?: PDFParsingResult;
  parsing_error?: string; // Alias for error_message
  error_message?: string;
  awards_extracted?: number; // Number of awards extracted
  rules_extracted?: number; // Number of rules extracted
  processing_time?: number; // Processing time in seconds
  created_at: string;
  updated_at: string;
  
  // Populated relations
  award?: Award;
  award_title?: string;
  award_code?: string;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message: string;
  timestamp: string;
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  message: string;
  timestamp: string;
}

export interface ErrorResponse {
  success: false;
  error: {
    type: string;
    message: string;
    details?: any;
  };
  timestamp: string;
}

// ============================================================================
// Form Types
// ============================================================================

export interface AwardFormData {
  code: string;
  title: string;
  description?: string;
  industry?: string;
  effective_date?: string;
  expiry_date?: string;
  status: 'active' | 'inactive' | 'draft';
}

export interface ClassificationFormData {
  award_id: number;
  level: string;
  title: string;
  description?: string;
  minimum_wage?: number;
}

export interface RuleFormData {
  award_id: number;
  category: string;
  subcategory?: string;
  title: string;
  description: string;
  conditions?: string;
  rate?: number;
  rate_type?: 'hourly' | 'daily' | 'weekly' | 'percentage' | 'fixed';
  calculation_method?: string;
  effective_date?: string;
  expiry_date?: string;
  status: 'active' | 'inactive' | 'draft';
}

export interface EmployeeFormData {
  employee_id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  classification_id?: number;
  hire_date?: string;
  employment_type?: 'full-time' | 'part-time' | 'casual' | 'contract';
  status: 'active' | 'inactive';
}

export interface DocumentUploadFormData {
  title: string;
  description?: string;
  award_id?: number;
  file: File;
}

// ============================================================================
// Query Parameters
// ============================================================================

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface SortParams {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SearchParams {
  search?: string;
}

export interface FilterParams {
  status?: string;
  industry?: string;
  category?: string;
  award_id?: number;
  classification_id?: number;
  employee_id?: string;
}

export type QueryParams = PaginationParams & SortParams & SearchParams & FilterParams;

// Document-specific query parameters
export interface DocumentQueryParams extends QueryParams {
  created_after?: string;
  created_before?: string;
}

// ============================================================================
// Statistics Types
// ============================================================================

export interface AwardStats {
  total: number;
  byStatus: Record<string, number>;
  byIndustry: Record<string, number>;
  recentlyCreated: number;
}

export interface RuleStats {
  total: number;
  byCategory: Record<string, number>;
  byStatus: Record<string, number>;
  averageRate: number;
}

export interface EmployeeStats {
  total: number;
  byStatus: Record<string, number>;
  byEmploymentType: Record<string, number>;
  byClassification: Record<string, number>;
}

export interface DocumentStats {
  total: number;
  byStatus: Record<string, number>;
  recentlyUploaded: number;
  totalFileSize: number;
}

export interface SystemStats {
  awards: AwardStats;
  rules: RuleStats;
  employees: EmployeeStats;
  documents: DocumentStats;
}

// ============================================================================
// UI State Types
// ============================================================================

export interface LoadingState {
  isLoading: boolean;
  error?: string | null;
}

export interface TableState {
  selectedRowKeys: React.Key[];
  pagination: {
    current: number;
    pageSize: number;
    total: number;
  };
  sorter: {
    field?: string;
    order?: 'ascend' | 'descend';
  };
  filters: Record<string, any>;
}

export interface ModalState {
  isVisible: boolean;
  mode: 'create' | 'edit' | 'view';
  record?: any;
}

export interface DrawerState {
  isVisible: boolean;
  title: string;
  content?: React.ReactNode;
}

// ============================================================================
// Navigation Types
// ============================================================================

export interface MenuItem {
  key: string;
  label: string;
  icon?: React.ReactNode;
  path?: string;
  children?: MenuItem[];
}

export interface BreadcrumbItem {
  title: string;
  path?: string;
}

// ============================================================================
// Theme Types
// ============================================================================

export interface ThemeConfig {
  primaryColor: string;
  borderRadius: number;
  fontSize: number;
  isDarkMode: boolean;
}

// ============================================================================
// File Upload Types
// ============================================================================

export interface UploadFile {
  uid: string;
  name: string;
  status: 'uploading' | 'done' | 'error' | 'removed';
  url?: string;
  response?: any;
  error?: any;
  size?: number;
  type?: string;
}

// ============================================================================
// Chart Data Types
// ============================================================================

export interface ChartDataPoint {
  name: string;
  value: number;
  color?: string;
}

export interface TimeSeriesDataPoint {
  date: string;
  value: number;
  category?: string;
}

// ============================================================================
// Utility Types
// ============================================================================

export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// ============================================================================
// Constants
// ============================================================================

export const EMPLOYMENT_TYPES = [
  { value: 'full-time', label: 'Full Time' },
  { value: 'part-time', label: 'Part Time' },
  { value: 'casual', label: 'Casual' },
  { value: 'contract', label: 'Contract' }
] as const;

export const EMPLOYEE_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'terminated', label: 'Terminated' }
] as const;

export const AWARD_STATUSES = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'draft', label: 'Draft' }
] as const;

export const RULE_CATEGORIES = [
  { value: 'overtime', label: 'Overtime' },
  { value: 'penalty_rate', label: 'Penalty Rate' },
  { value: 'allowance', label: 'Allowance' },
  { value: 'loading', label: 'Loading' },
  { value: 'shift_differential', label: 'Shift Differential' }
] as const;

export const RATE_TYPES = [
  { value: 'hourly', label: 'Hourly' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'percentage', label: 'Percentage' },
  { value: 'fixed', label: 'Fixed Amount' }
] as const;

export const INDUSTRIES = [
  { value: 'Construction', label: 'Construction' },
  { value: 'Hospitality', label: 'Hospitality' },
  { value: 'Manufacturing', label: 'Manufacturing' },
  { value: 'Retail', label: 'Retail' },
  { value: 'Transport', label: 'Transport' },
  { value: 'Healthcare', label: 'Healthcare' },
  { value: 'Education', label: 'Education' },
  { value: 'General', label: 'General' }
] as const;