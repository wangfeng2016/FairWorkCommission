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
export interface WorkConditionDef {
    type: 'time_based' | 'day_based' | 'shift_based' | 'duration_based';
    name: string;
    description: string;
    timeRange?: {
        start: string;
        end: string;
    };
    dayType?: 'weekday' | 'saturday' | 'sunday' | 'public_holiday';
    shiftType?: 'evening' | 'night' | 'continuous_night';
    durationCondition?: {
        operator: '>' | '<' | '>=';
        value: number;
        unit: 'hours' | 'weeks';
    };
}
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
export interface ExtractedClassification {
    id: string;
    category: string;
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
export interface ExtractedAward {
    awardId: string;
    awardName: string;
    industry: string;
    effectiveDate: string;
    publishedDate: string;
    classifications: ExtractedClassification[];
    globalPayComponents: ExtractedPayComponent[];
    leaveEntitlements: ExtractedLeaveEntitlement[];
    confidence_score: number;
    extracted_from_page?: number;
    raw_text?: string;
}
export interface ExtractedLeaveEntitlement {
    type: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
    entitlementHours: number;
    accrualRate: number;
    conditions?: string;
    applicableClassifications: string[];
    confidence_score: number;
}
export interface PDFParsingResult {
    award: ExtractedAward;
    tables: ParsedTableData[];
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
    classification?: string;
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
    file_name: string;
    original_filename: string;
    file_path: string;
    file_size: number;
    file_hash: string;
    mime_type: string;
    title?: string;
    description?: string;
    award_id?: number;
    status: 'uploaded' | 'parsing' | 'processing' | 'completed' | 'failed';
    parsing_status?: 'uploaded' | 'parsing' | 'processing' | 'completed' | 'failed';
    progress?: number;
    uploaded_at: string;
    parsing_started_at?: Date;
    parsed_at?: Date;
    parsing_result?: Record<string, unknown>;
    parsing_error?: string;
    error_message?: string;
    awards_extracted?: number;
    processing_time?: number;
    created_at: Date;
    updated_at: Date;
    created_by?: string;
}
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
export declare class ValidationError extends Error {
    field?: string | undefined;
    constructor(message: string, field?: string | undefined);
}
export declare class NotFoundError extends Error {
    constructor(message: string);
}
export declare class ConflictError extends Error {
    constructor(message: string);
}
export declare class PDFParsingError extends Error {
    details?: Record<string, unknown> | undefined;
    constructor(message: string, details?: Record<string, unknown> | undefined);
}
//# sourceMappingURL=index.d.ts.map