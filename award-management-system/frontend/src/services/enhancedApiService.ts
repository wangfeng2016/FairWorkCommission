// Enhanced API Service for Award Management System
// 与后端增强服务进行通信的前端API服务

import axios, { AxiosResponse } from 'axios';
import {
  EnhancedPDFParsingResult,
  EnhancedParsingSession,
  EnhancedSessionData,
  EnhancedBatchOperation,
  EnhancedConfirmationResult,
  EnhancedApiResponse,
  EnhancedSessionStats,
  EnhancedFilterOptions,
  EnhancedSearchOptions,
  EnhancedAward,
  EnhancedClassification,
  EnhancedPayComponent,
  EnhancedLeaveEntitlement,
  EnhancedTableData
} from '../types/enhanced';

// API Base Configuration
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for authentication
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized access
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============================================================================
// Enhanced PDF Parsing Service
// ============================================================================

class EnhancedPDFParsingService {
  /**
   * Parse PDF document using enhanced parsing service
   */
  static async parsePDFDocument(
    file: File,
    options?: {
      extractTables?: boolean;
      confidenceThreshold?: number;
      enableRuleEngine?: boolean;
    }
  ): Promise<EnhancedPDFParsingResult> {
    const formData = new FormData();
    formData.append('pdf', file);
    
    if (options) {
      formData.append('options', JSON.stringify(options));
    }

    const response: AxiosResponse<EnhancedApiResponse<EnhancedPDFParsingResult>> = 
      await apiClient.post('/enhanced/parse-pdf', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

    return response.data.data;
  }

  /**
   * Get parsing status for long-running operations
   */
  static async getParsingStatus(jobId: string): Promise<{
    status: 'pending' | 'processing' | 'completed' | 'failed';
    progress: number;
    result?: EnhancedPDFParsingResult;
    error?: string;
  }> {
    const response = await apiClient.get(`/enhanced/parse-status/${jobId}`);
    return response.data.data;
  }
}

// ============================================================================
// Enhanced Parsing Preview Service
// ============================================================================

class EnhancedParsingPreviewService {
  /**
   * 基于现有文档创建增强版解析会话
   */
  static async createSessionFromDocument(documentId: number): Promise<{
    sessionToken: string;
    message: string;
  }> {
    const response: AxiosResponse<EnhancedApiResponse<{ sessionToken: string; message: string }>> = 
      await apiClient.post(`/v1/enhanced-parsing-preview/sessions/from-document/${documentId}`);

    return response.data.data;
  }

  /**
   * Create a new parsing session
   */
  static async createParsingSession(
    documentId: number,
    parsingResult: EnhancedPDFParsingResult
  ): Promise<EnhancedParsingSession> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedParsingSession>> = 
      await apiClient.post('/v1/enhanced-parsing-preview/sessions', {
        documentId,
        filePath: parsingResult.filePath
      });

    return response.data.data;
  }

  /**
   * Get parsing session data
   */
  static async getParsingSession(
    sessionId: number,
    options?: {
      includeRawText?: boolean;
      filters?: EnhancedFilterOptions;
      search?: EnhancedSearchOptions;
    }
  ): Promise<EnhancedSessionData> {
    const params = new URLSearchParams();
    if (options?.includeRawText) {
      params.append('includeRawText', 'true');
    }
    if (options?.filters) {
      params.append('filters', JSON.stringify(options.filters));
    }
    if (options?.search) {
      params.append('search', JSON.stringify(options.search));
    }

    const response: AxiosResponse<EnhancedApiResponse<EnhancedSessionData>> = 
      await apiClient.get(`/v1/enhanced-parsing-preview/sessions/${sessionId}?${params.toString()}`);

    return response.data.data;
  }

  /**
   * Update a pending item
   */
  static async updatePendingItem(
    sessionId: number,
    itemType: 'award' | 'classification' | 'payComponent' | 'leaveEntitlement' | 'table',
    itemId: number,
    updates: any
  ): Promise<void> {
    await apiClient.put(
      `/v1/enhanced-parsing-preview/sessions/${sessionId}/items/${itemType}/${itemId}`,
      updates
    );
  }

  /**
   * Perform batch operations on pending items
   */
  static async batchOperation(
    sessionId: number,
    operation: EnhancedBatchOperation
  ): Promise<{
    processed: number;
    successful: number;
    failed: number;
    errors: string[];
  }> {
    const response = await apiClient.post(
      `/v1/enhanced-parsing-preview/sessions/${sessionId}/batch`,
      operation
    );

    return response.data.data;
  }

  /**
   * Confirm parsing session and save to database
   */
  static async confirmParsingSession(
    sessionId: number,
    options?: {
      autoConfirmHighConfidence?: boolean;
      confidenceThreshold?: number;
    }
  ): Promise<EnhancedConfirmationResult> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedConfirmationResult>> = 
      await apiClient.post(`/v1/enhanced-parsing-preview/sessions/${sessionId}/confirm`, options || {});

    return response.data.data;
  }

  /**
   * Cancel parsing session
   */
  static async cancelParsingSession(sessionId: number): Promise<void> {
    await apiClient.post(`/v1/enhanced-parsing-preview/sessions/${sessionId}/cancel`);
  }

  /**
   * Get session statistics
   */
  static async getSessionStats(sessionId: number): Promise<EnhancedSessionStats> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedSessionStats>> = 
      await apiClient.get(`/v1/enhanced-parsing-preview/sessions/${sessionId}/stats`);

    return response.data.data;
  }
}

// ============================================================================
// Enhanced Award Management Service
// ============================================================================

class EnhancedAwardService {
  /**
   * Get all awards with enhanced data
   */
  static async getAwards(options?: {
    includeClassifications?: boolean;
    includePayComponents?: boolean;
    includeLeaveEntitlements?: boolean;
    page?: number;
    limit?: number;
    search?: string;
    filters?: {
      industry?: string[];
      effectiveDateRange?: { start: string; end: string };
    };
  }): Promise<{
    awards: EnhancedAward[];
    total: number;
    page: number;
    limit: number;
  }> {
    const params = new URLSearchParams();
    if (options?.includeClassifications) params.append('includeClassifications', 'true');
    if (options?.includePayComponents) params.append('includePayComponents', 'true');
    if (options?.includeLeaveEntitlements) params.append('includeLeaveEntitlements', 'true');
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());
    if (options?.search) params.append('search', options.search);
    if (options?.filters) params.append('filters', JSON.stringify(options.filters));

    const response = await apiClient.get(`/enhanced/awards?${params.toString()}`);
    return response.data.data;
  }

  /**
   * Get single award with full hierarchy
   */
  static async getAward(awardId: number): Promise<EnhancedAward> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedAward>> = 
      await apiClient.get(`/enhanced/awards/${awardId}`);

    return response.data.data;
  }

  /**
   * Create new award
   */
  static async createAward(awardData: Partial<EnhancedAward>): Promise<EnhancedAward> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedAward>> = 
      await apiClient.post('/enhanced/awards', awardData);

    return response.data.data;
  }

  /**
   * Update award
   */
  static async updateAward(awardId: number, updates: Partial<EnhancedAward>): Promise<EnhancedAward> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedAward>> = 
      await apiClient.put(`/enhanced/awards/${awardId}`, updates);

    return response.data.data;
  }

  /**
   * Delete award
   */
  static async deleteAward(awardId: number): Promise<void> {
    await apiClient.delete(`/enhanced/awards/${awardId}`);
  }
}

// ============================================================================
// Enhanced Classification Service
// ============================================================================

class EnhancedClassificationService {
  /**
   * Get classifications for an award
   */
  static async getClassifications(
    awardId: number,
    options?: {
      includePayComponents?: boolean;
      page?: number;
      limit?: number;
    }
  ): Promise<{
    classifications: EnhancedClassification[];
    total: number;
  }> {
    const params = new URLSearchParams();
    if (options?.includePayComponents) params.append('includePayComponents', 'true');
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());

    const response = await apiClient.get(
      `/enhanced/awards/${awardId}/classifications?${params.toString()}`
    );
    return response.data.data;
  }

  /**
   * Create new classification
   */
  static async createClassification(
    awardId: number,
    classificationData: Partial<EnhancedClassification>
  ): Promise<EnhancedClassification> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedClassification>> = 
      await apiClient.post(`/enhanced/awards/${awardId}/classifications`, classificationData);

    return response.data.data;
  }

  /**
   * Update classification
   */
  static async updateClassification(
    classificationId: number,
    updates: Partial<EnhancedClassification>
  ): Promise<EnhancedClassification> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedClassification>> = 
      await apiClient.put(`/enhanced/classifications/${classificationId}`, updates);

    return response.data.data;
  }

  /**
   * Delete classification
   */
  static async deleteClassification(classificationId: number): Promise<void> {
    await apiClient.delete(`/enhanced/classifications/${classificationId}`);
  }
}

// ============================================================================
// Enhanced Pay Component Service
// ============================================================================

class EnhancedPayComponentService {
  /**
   * Get pay components for an award
   */
  static async getPayComponents(
    awardId: number,
    options?: {
      type?: 'penalty_rate' | 'allowance' | 'base_rate';
      classificationId?: number;
      page?: number;
      limit?: number;
    }
  ): Promise<{
    payComponents: EnhancedPayComponent[];
    total: number;
  }> {
    const params = new URLSearchParams();
    if (options?.type) params.append('type', options.type);
    if (options?.classificationId) params.append('classificationId', options.classificationId.toString());
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());

    const response = await apiClient.get(
      `/enhanced/awards/${awardId}/pay-components?${params.toString()}`
    );
    return response.data.data;
  }

  /**
   * Create new pay component
   */
  static async createPayComponent(
    awardId: number,
    payComponentData: Partial<EnhancedPayComponent>
  ): Promise<EnhancedPayComponent> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedPayComponent>> = 
      await apiClient.post(`/enhanced/awards/${awardId}/pay-components`, payComponentData);

    return response.data.data;
  }

  /**
   * Update pay component
   */
  static async updatePayComponent(
    payComponentId: number,
    updates: Partial<EnhancedPayComponent>
  ): Promise<EnhancedPayComponent> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedPayComponent>> = 
      await apiClient.put(`/enhanced/pay-components/${payComponentId}`, updates);

    return response.data.data;
  }

  /**
   * Delete pay component
   */
  static async deletePayComponent(payComponentId: number): Promise<void> {
    await apiClient.delete(`/enhanced/pay-components/${payComponentId}`);
  }

  /**
   * Test pay component calculation
   */
  static async testPayComponentCalculation(
    payComponentId: number,
    testData: {
      baseRate: number;
      hoursWorked: number;
      workPeriod: {
        startTime: string;
        endTime: string;
        date: string;
      };
    }
  ): Promise<{
    result: number;
    breakdown: any;
    conditionsEvaluated: any[];
  }> {
    const response = await apiClient.post(
      `/enhanced/pay-components/${payComponentId}/test`,
      testData
    );
    return response.data.data;
  }
}

// ============================================================================
// Enhanced Leave Entitlement Service
// ============================================================================

class EnhancedLeaveEntitlementService {
  /**
   * Get leave entitlements for an award
   */
  static async getLeaveEntitlements(
    awardId: number,
    options?: {
      type?: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
      page?: number;
      limit?: number;
    }
  ): Promise<{
    leaveEntitlements: EnhancedLeaveEntitlement[];
    total: number;
  }> {
    const params = new URLSearchParams();
    if (options?.type) params.append('type', options.type);
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());

    const response = await apiClient.get(
      `/enhanced/awards/${awardId}/leave-entitlements?${params.toString()}`
    );
    return response.data.data;
  }

  /**
   * Create new leave entitlement
   */
  static async createLeaveEntitlement(
    awardId: number,
    leaveEntitlementData: Partial<EnhancedLeaveEntitlement>
  ): Promise<EnhancedLeaveEntitlement> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedLeaveEntitlement>> = 
      await apiClient.post(`/enhanced/awards/${awardId}/leave-entitlements`, leaveEntitlementData);

    return response.data.data;
  }

  /**
   * Update leave entitlement
   */
  static async updateLeaveEntitlement(
    leaveEntitlementId: number,
    updates: Partial<EnhancedLeaveEntitlement>
  ): Promise<EnhancedLeaveEntitlement> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedLeaveEntitlement>> = 
      await apiClient.put(`/enhanced/leave-entitlements/${leaveEntitlementId}`, updates);

    return response.data.data;
  }

  /**
   * Delete leave entitlement
   */
  static async deleteLeaveEntitlement(leaveEntitlementId: number): Promise<void> {
    await apiClient.delete(`/enhanced/leave-entitlements/${leaveEntitlementId}`);
  }
}

// ============================================================================
// Enhanced Table Service
// ============================================================================

class EnhancedTableService {
  /**
   * Get tables for a parsing session
   */
  static async getTables(
    sessionId: number,
    options?: {
      type?: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other';
      page?: number;
      limit?: number;
    }
  ): Promise<{
    tables: EnhancedTableData[];
    total: number;
  }> {
    const params = new URLSearchParams();
    if (options?.type) params.append('type', options.type);
    if (options?.page) params.append('page', options.page.toString());
    if (options?.limit) params.append('limit', options.limit.toString());

    const response = await apiClient.get(
      `/enhanced/parsing-sessions/${sessionId}/tables?${params.toString()}`
    );
    return response.data.data;
  }

  /**
   * Update table data
   */
  static async updateTable(
    tableId: string,
    updates: Partial<EnhancedTableData>
  ): Promise<EnhancedTableData> {
    const response: AxiosResponse<EnhancedApiResponse<EnhancedTableData>> = 
      await apiClient.put(`/enhanced/tables/${tableId}`, updates);

    return response.data.data;
  }

  /**
   * Convert table to structured data
   */
  static async convertTableToStructuredData(
    tableId: string,
    conversionType: 'classification' | 'payComponent' | 'leaveEntitlement'
  ): Promise<{
    success: boolean;
    createdItems: number;
    errors: string[];
  }> {
    const response = await apiClient.post(
      `/enhanced/tables/${tableId}/convert`,
      { conversionType }
    );
    return response.data.data;
  }
}

// ============================================================================
// Enhanced Payroll Rule Engine Service
// ============================================================================

class EnhancedPayrollRuleEngineService {
  /**
   * Calculate payroll for an employee
   */
  static async calculatePayroll(
    awardId: number,
    employeeData: {
      classificationId: string;
      workPeriods: {
        startTime: string;
        endTime: string;
        date: string;
        breakMinutes?: number;
      }[];
      baseRate?: number;
    }
  ): Promise<{
    totalPay: number;
    breakdown: {
      basePay: number;
      penalties: { name: string; amount: number; }[];
      allowances: { name: string; amount: number; }[];
    };
    calculations: any[];
  }> {
    const response = await apiClient.post(
      `/enhanced/awards/${awardId}/calculate-payroll`,
      employeeData
    );
    return response.data.data;
  }

  /**
   * Test rule engine with sample data
   */
  static async testRuleEngine(
    awardId: number,
    testScenarios: any[]
  ): Promise<{
    results: any[];
    summary: {
      totalScenarios: number;
      successful: number;
      failed: number;
    };
  }> {
    const response = await apiClient.post(
      `/enhanced/awards/${awardId}/test-rules`,
      { scenarios: testScenarios }
    );
    return response.data.data;
  }
}

// ============================================================================
// Enhanced Data Migration Service
// ============================================================================

class EnhancedDataMigrationService {
  /**
   * Get migration status
   */
  static async getMigrationStatus(): Promise<{
    isRequired: boolean;
    oldDataCount: {
      awards: number;
      classifications: number;
      rules: number;
    };
    newDataCount: {
      awards: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
    };
    lastMigrationDate?: string;
  }> {
    const response = await apiClient.get('/enhanced/migration/status');
    return response.data.data;
  }

  /**
   * Start data migration
   */
  static async startMigration(options?: {
    dryRun?: boolean;
    batchSize?: number;
    skipExisting?: boolean;
    validate?: boolean;
  }): Promise<{
    jobId: string;
    estimatedDuration: number;
  }> {
    const response = await apiClient.post('/enhanced/migration/start', options || {});
    return response.data.data;
  }

  /**
   * Get migration progress
   */
  static async getMigrationProgress(jobId: string): Promise<{
    status: 'pending' | 'running' | 'completed' | 'failed';
    progress: number;
    currentStep: string;
    result?: {
      migratedAwards: number;
      migratedClassifications: number;
      migratedPayComponents: number;
      createdLeaveEntitlements: number;
      errors: string[];
    };
    error?: string;
  }> {
    const response = await apiClient.get(`/enhanced/migration/progress/${jobId}`);
    return response.data.data;
  }
}

// ============================================================================
// Export all services
// ============================================================================

export {
  EnhancedPDFParsingService,
  EnhancedParsingPreviewService,
  EnhancedAwardService,
  EnhancedClassificationService,
  EnhancedPayComponentService,
  EnhancedLeaveEntitlementService,
  EnhancedTableService,
  EnhancedPayrollRuleEngineService,
  EnhancedDataMigrationService,
};

// Default export for convenience
export default {
  PDFParsing: EnhancedPDFParsingService,
  ParsingPreview: EnhancedParsingPreviewService,
  Award: EnhancedAwardService,
  Classification: EnhancedClassificationService,
  PayComponent: EnhancedPayComponentService,
  LeaveEntitlement: EnhancedLeaveEntitlementService,
  Table: EnhancedTableService,
  PayrollRuleEngine: EnhancedPayrollRuleEngineService,
  DataMigration: EnhancedDataMigrationService,
};