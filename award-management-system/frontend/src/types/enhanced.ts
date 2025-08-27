// Enhanced Frontend Types for Award Management System
// 支持新的层次化数据结构，与后端增强类型保持一致

// ============================================================================
// Enhanced Core Entity Types (matching enhanced backend)
// ============================================================================

// Enhanced Award Interface
export interface EnhancedAward {
  id: number;
  awardId: string;
  awardName: string;
  industry: string;
  effectiveDate: string;
  publishedDate: string;
  confidenceScore: number;
  rawText?: string;
  extractedFromPage: number;
  created_at: string;
  updated_at: string;
  
  // Hierarchical relations
  classifications: EnhancedClassification[];
  globalPayComponents: EnhancedPayComponent[];
  leaveEntitlements: EnhancedLeaveEntitlement[];
}

// Enhanced Classification Interface
export interface EnhancedClassification {
  id: number;
  awardId: number;
  classificationId: string;
  category: string;
  grade: number;
  level: number;
  title: string;
  weeklyRate: number;
  hourlyRate: number;
  confidenceScore: number;
  rawText?: string;
  extractedFromPage: number;
  created_at: string;
  updated_at: string;
  
  // Classification-specific pay components
  payComponents: EnhancedPayComponent[];
}

// Enhanced Pay Component Interface
export interface EnhancedPayComponent {
  id: number;
  awardId: number;
  componentId: string;
  type: 'penalty_rate' | 'allowance' | 'base_rate';
  name: string;
  calculation: {
    method: string;
    value: number;
    baseRate?: string;
  };
  conditions: PayComponentCondition[];
  applicableClassifications: string[];
  confidenceScore: number;
  rawText?: string;
  extractedFromPage: number;
  created_at: string;
  updated_at: string;
}

// Pay Component Condition Interface
export interface PayComponentCondition {
  type: 'time_range' | 'day_of_week' | 'hours_worked' | 'date_range' | 'duration';
  operator: 'equals' | 'greater_than' | 'less_than' | 'between' | 'in' | 'not_in';
  value: any;
  description?: string;
}

// Enhanced Leave Entitlement Interface
export interface EnhancedLeaveEntitlement {
  id: number;
  awardId: number;
  type: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
  entitlementHours: number;
  accrualRate: number;
  conditions: string;
  applicableClassifications: string[];
  confidenceScore: number;
  created_at: string;
  updated_at: string;
}

// Enhanced Table Data Interface
export interface EnhancedTableData {
  id: string;
  type: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other';
  title?: string;
  pageNumber: number;
  headers: string[];
  rows: TableRow[];
  metadata: {
    confidence: number;
    rowCount: number;
    columnCount: number;
    extractedFromPage: number;
  };
  confidence: number;
}

// Table Row Interface
export interface TableRow {
  cells: TableCell[];
  metadata?: {
    isHeader?: boolean;
    confidence?: number;
  };
}

// Table Cell Interface
export interface TableCell {
  value: string;
  type: 'text' | 'number' | 'currency' | 'percentage' | 'date';
  confidence?: number;
  metadata?: {
    originalValue?: string;
    parsedValue?: any;
  };
}

// ============================================================================
// Enhanced Parsing Result Types
// ============================================================================

export interface EnhancedPDFParsingResult {
  award: EnhancedAward;
  tables: EnhancedTableData[];
  confidenceScore: number;
  parsingMetadata: {
    totalPages: number;
    parsingDurationMs: number;
    tablesFound: number;
    classificationTables: number;
    payComponentTables: number;
    warnings: string[];
  };
}

// ============================================================================
// Enhanced Parsing Preview Types
// ============================================================================

// Enhanced Parsing Session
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
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

// Base Pending Item Interface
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

// Enhanced Pending Award
export interface EnhancedPendingAward extends EnhancedPendingItem {
  // Extracted data
  extractedAwardId: string;
  extractedAwardName: string;
  extractedIndustry: string;
  extractedEffectiveDate: string;
  extractedPublishedDate: string;
  
  // User confirmed/edited data
  finalAwardId?: string;
  finalAwardName?: string;
  finalIndustry?: string;
  finalEffectiveDate?: string;
  finalPublishedDate?: string;
  
  // Related data counts
  classificationsCount: number;
  payComponentsCount: number;
  leaveEntitlementsCount: number;
}

// Enhanced Pending Classification
export interface EnhancedPendingClassification extends EnhancedPendingItem {
  // Extracted data
  extractedId: string;
  extractedCategory: string;
  extractedGrade: number;
  extractedLevel: number;
  extractedTitle: string;
  extractedWeeklyRate: number;
  extractedHourlyRate: number;
  
  // User confirmed/edited data
  finalId?: string;
  finalCategory?: string;
  finalGrade?: number;
  finalLevel?: number;
  finalTitle?: string;
  finalWeeklyRate?: number;
  finalHourlyRate?: number;
  
  // Related data counts
  payComponentsCount: number;
}

// Enhanced Pending Pay Component
export interface EnhancedPendingPayComponent extends EnhancedPendingItem {
  // Extracted data
  extractedId: string;
  extractedType: 'penalty_rate' | 'allowance' | 'base_rate';
  extractedName: string;
  extractedCalculationMethod: string;
  extractedCalculationValue: number;
  extractedBaseRate?: string;
  extractedConditions: string; // JSON string
  extractedApplicableClassifications: string; // JSON string
  
  // User confirmed/edited data
  finalId?: string;
  finalType?: 'penalty_rate' | 'allowance' | 'base_rate';
  finalName?: string;
  finalCalculationMethod?: string;
  finalCalculationValue?: number;
  finalBaseRate?: string;
  finalConditions?: string;
  finalApplicableClassifications?: string;
}

// Enhanced Pending Leave Entitlement
export interface EnhancedPendingLeaveEntitlement extends EnhancedPendingItem {
  // Extracted data
  extractedType: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
  extractedEntitlementHours: number;
  extractedAccrualRate: number;
  extractedConditions: string;
  extractedApplicableClassifications: string; // JSON string
  
  // User confirmed/edited data
  finalType?: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
  finalEntitlementHours?: number;
  finalAccrualRate?: number;
  finalConditions?: string;
  finalApplicableClassifications?: string;
}

// Enhanced Pending Table
export interface EnhancedPendingTable extends EnhancedPendingItem {
  // Extracted data
  extractedId: string;
  extractedType: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other';
  extractedTitle: string;
  extractedPageNumber: number;
  extractedRowCount: number;
  extractedColumnCount: number;
  extractedHeaders: string; // JSON string
  extractedData: string; // JSON string
  extractedMetadata: string; // JSON string
  
  // User confirmed/edited data
  finalType?: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other';
  finalTitle?: string;
  finalHeaders?: string;
  finalData?: string;
}

// Enhanced Batch Operation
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

// Enhanced Session Data
export interface EnhancedSessionData {
  session: EnhancedParsingSession;
  award: EnhancedPendingAward;
  classifications: EnhancedPendingClassification[];
  payComponents: EnhancedPendingPayComponent[];
  leaveEntitlements: EnhancedPendingLeaveEntitlement[];
  tables: EnhancedPendingTable[];
}

// ============================================================================
// Enhanced Form Data Types
// ============================================================================

export interface EnhancedAwardFormData {
  awardId: string;
  awardName: string;
  industry: string;
  effectiveDate: string;
  publishedDate: string;
}

export interface EnhancedClassificationFormData {
  classificationId: string;
  category: string;
  grade: number;
  level: number;
  title: string;
  weeklyRate: number;
  hourlyRate: number;
}

export interface EnhancedPayComponentFormData {
  componentId: string;
  type: 'penalty_rate' | 'allowance' | 'base_rate';
  name: string;
  calculationMethod: string;
  calculationValue: number;
  baseRate?: string;
  conditions: PayComponentCondition[];
  applicableClassifications: string[];
}

export interface EnhancedLeaveEntitlementFormData {
  type: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
  entitlementHours: number;
  accrualRate: number;
  conditions: string;
  applicableClassifications: string[];
}

// ============================================================================
// Enhanced Statistics Types
// ============================================================================

export interface EnhancedSessionStats {
  total: {
    award: number;
    classifications: number;
    payComponents: number;
    leaveEntitlements: number;
    tables: number;
  };
  byStatus: {
    pending: {
      award: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
      tables: number;
    };
    confirmed: {
      award: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
      tables: number;
    };
    rejected: {
      award: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
      tables: number;
    };
    edited: {
      award: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
      tables: number;
    };
  };
  confidence: {
    average: {
      award: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
      tables: number;
    };
    lowConfidence: {
      award: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
      tables: number;
    };
  };
  metadata?: any;
}

// ============================================================================
// Enhanced API Response Types
// ============================================================================

export interface EnhancedApiResponse<T = any> {
  success: boolean;
  data: T;
  message: string;
  timestamp: string;
}

export interface EnhancedConfirmationResult {
  confirmedAward: number;
  confirmedClassifications: number;
  confirmedPayComponents: number;
  confirmedLeaveEntitlements: number;
  confirmedTables: number;
}

// ============================================================================
// Enhanced UI Component Props Types
// ============================================================================

export interface EnhancedItemCardProps {
  item: EnhancedPendingItem;
  itemType: 'award' | 'classification' | 'payComponent' | 'leaveEntitlement' | 'table';
  onUpdate: (itemId: number, updates: any) => void;
  onStatusChange: (itemId: number, status: 'confirmed' | 'rejected') => void;
  showDetails?: boolean;
  isSelected?: boolean;
  onSelect?: (itemId: number, selected: boolean) => void;
}

export interface EnhancedBatchOperationProps {
  selectedItems: {
    award: number[];
    classification: number[];
    payComponent: number[];
    leaveEntitlement: number[];
    table: number[];
  };
  onBatchOperation: (operation: EnhancedBatchOperation) => void;
  disabled?: boolean;
}

export interface EnhancedSessionOverviewProps {
  session: EnhancedParsingSession;
  stats: EnhancedSessionStats;
  onRefresh: () => void;
}

// ============================================================================
// Enhanced Filter and Search Types
// ============================================================================

export interface EnhancedFilterOptions {
  status?: ('pending' | 'confirmed' | 'rejected' | 'edited')[];
  confidenceRange?: {
    min: number;
    max: number;
  };
  itemTypes?: ('award' | 'classification' | 'payComponent' | 'leaveEntitlement' | 'table')[];
  payComponentTypes?: ('penalty_rate' | 'allowance' | 'base_rate')[];
  leaveTypes?: ('annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave')[];
  tableTypes?: ('classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other')[];
  pageNumbers?: number[];
}

export interface EnhancedSearchOptions {
  query?: string;
  searchFields?: ('name' | 'title' | 'description' | 'conditions' | 'rawText')[];
  caseSensitive?: boolean;
  useRegex?: boolean;
}

// ============================================================================
// Enhanced Constants
// ============================================================================

export const ENHANCED_PAY_COMPONENT_TYPES = [
  { value: 'penalty_rate', label: 'Penalty Rate' },
  { value: 'allowance', label: 'Allowance' },
  { value: 'base_rate', label: 'Base Rate' }
] as const;

export const ENHANCED_LEAVE_TYPES = [
  { value: 'annual_leave', label: 'Annual Leave' },
  { value: 'sick_leave', label: 'Sick Leave' },
  { value: 'long_service_leave', label: 'Long Service Leave' },
  { value: 'parental_leave', label: 'Parental Leave' }
] as const;

export const ENHANCED_TABLE_TYPES = [
  { value: 'classification_rates', label: 'Classification Rates' },
  { value: 'penalty_rates', label: 'Penalty Rates' },
  { value: 'allowances', label: 'Allowances' },
  { value: 'leave_entitlements', label: 'Leave Entitlements' },
  { value: 'other', label: 'Other' }
] as const;

export const ENHANCED_CALCULATION_METHODS = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'fixed_amount', label: 'Fixed Amount' },
  { value: 'multiplier', label: 'Multiplier' },
  { value: 'hourly_rate', label: 'Hourly Rate' },
  { value: 'daily_rate', label: 'Daily Rate' }
] as const;

export const ENHANCED_CONDITION_TYPES = [
  { value: 'time_range', label: 'Time Range' },
  { value: 'day_of_week', label: 'Day of Week' },
  { value: 'hours_worked', label: 'Hours Worked' },
  { value: 'date_range', label: 'Date Range' },
  { value: 'duration', label: 'Duration' }
] as const;

export const ENHANCED_CONDITION_OPERATORS = [
  { value: 'equals', label: 'Equals' },
  { value: 'greater_than', label: 'Greater Than' },
  { value: 'less_than', label: 'Less Than' },
  { value: 'between', label: 'Between' },
  { value: 'in', label: 'In' },
  { value: 'not_in', label: 'Not In' }
] as const;

// ============================================================================
// Type Guards
// ============================================================================

export function isEnhancedPendingAward(item: EnhancedPendingItem): item is EnhancedPendingAward {
  return 'extractedAwardId' in item;
}

export function isEnhancedPendingClassification(item: EnhancedPendingItem): item is EnhancedPendingClassification {
  return 'extractedCategory' in item;
}

export function isEnhancedPendingPayComponent(item: EnhancedPendingItem): item is EnhancedPendingPayComponent {
  return 'extractedType' in item && 'extractedCalculationMethod' in item;
}

export function isEnhancedPendingLeaveEntitlement(item: EnhancedPendingItem): item is EnhancedPendingLeaveEntitlement {
  return 'extractedEntitlementHours' in item;
}

export function isEnhancedPendingTable(item: EnhancedPendingItem): item is EnhancedPendingTable {
  return 'extractedRowCount' in item;
}