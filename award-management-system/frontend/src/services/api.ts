// API Service Layer
// 遵循Linux之父的设计哲学：简洁的API抽象，统一的错误处理

import axios, { AxiosInstance, AxiosResponse, AxiosError } from 'axios';
import {
  ApiResponse,
  PaginatedResponse,
  ErrorResponse,
  Award,
  Classification,
  Rule,
  Employee,
  DocumentParsingLog,
  QueryParams,
  AwardFormData,
  ClassificationFormData,
  RuleFormData,
  EmployeeFormData,
  DocumentUploadFormData,
  SystemStats
} from '../types';

// ============================================================================
// API Configuration
// ============================================================================

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
const API_TIMEOUT = 30000; // 30 seconds

// Create axios instance with default configuration
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  }
});

// ============================================================================
// Request/Response Interceptors
// ============================================================================

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    // Add authentication token if available
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Add request timestamp
    config.metadata = { startTime: Date.now() };
    
    console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    const duration = Date.now() - (response.config.metadata?.startTime || 0);
    console.log(`✅ API Response: ${response.config.method?.toUpperCase()} ${response.config.url} (${duration}ms)`);
    return response;
  },
  (error: AxiosError<ErrorResponse>) => {
    const duration = Date.now() - (error.config?.metadata?.startTime || 0);
    console.error(`❌ API Error: ${error.config?.method?.toUpperCase()} ${error.config?.url} (${duration}ms)`, error.response?.data);
    
    // Handle common error scenarios
    if (error.response?.status === 401) {
      // Unauthorized - redirect to login
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    
    return Promise.reject(error);
  }
);

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Build query string from parameters
 */
function buildQueryString(params: QueryParams): string {
  const searchParams = new URLSearchParams();
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  });
  
  return searchParams.toString();
}

/**
 * Handle API response
 */
function handleResponse<T>(response: AxiosResponse<T>): T {
  return response.data;
}

/**
 * Handle API error
 */
function handleError(error: AxiosError<ErrorResponse>): never {
  if (error.response?.data) {
    throw new Error(error.response.data.error.message || 'API request failed');
  }
  
  if (error.request) {
    throw new Error('Network error - please check your connection');
  }
  
  throw new Error(error.message || 'Unknown error occurred');
}

// ============================================================================
// Health Check API
// ============================================================================

export const healthApi = {
  /**
   * Basic health check
   */
  async check(): Promise<ApiResponse> {
    try {
      const response = await apiClient.get('/health');
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Detailed health check
   */
  async detailed(): Promise<ApiResponse> {
    try {
      const response = await apiClient.get('/health/detailed');
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  }
};

// ============================================================================
// Awards API
// ============================================================================

export const awardsApi = {
  /**
   * Get all awards with pagination and filtering
   */
  async getAll(params: QueryParams = {}): Promise<PaginatedResponse<Award>> {
    try {
      const queryString = buildQueryString(params);
      const response = await apiClient.get(`/api/v1/awards?${queryString}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get award by ID
   */
  async getById(id: number): Promise<ApiResponse<Award>> {
    try {
      const response = await apiClient.get(`/api/v1/awards/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Create new award
   */
  async create(data: AwardFormData): Promise<ApiResponse<Award>> {
    try {
      const response = await apiClient.post('/api/v1/awards', data);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Update award
   */
  async update(id: number, data: Partial<AwardFormData>): Promise<ApiResponse<Award>> {
    try {
      const response = await apiClient.put(`/api/v1/awards/${id}`, data);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Delete award
   */
  async delete(id: number): Promise<ApiResponse> {
    try {
      const response = await apiClient.delete(`/api/v1/awards/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get award statistics
   */
  async getStats(): Promise<ApiResponse> {
    try {
      const response = await apiClient.get('/api/v1/awards/stats/overview');
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  }
};

// ============================================================================
// Rules API
// ============================================================================

export const rulesApi = {
  /**
   * Get all rules with pagination and filtering
   */
  async getAll(params: QueryParams = {}): Promise<PaginatedResponse<Rule>> {
    try {
      const queryString = buildQueryString(params);
      const response = await apiClient.get(`/api/v1/rules?${queryString}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get rule by ID
   */
  async getById(id: number): Promise<ApiResponse<Rule>> {
    try {
      const response = await apiClient.get(`/api/v1/rules/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get rules by award ID
   */
  async getByAwardId(awardId: number, params: QueryParams = {}): Promise<PaginatedResponse<Rule>> {
    try {
      const queryString = buildQueryString(params);
      const response = await apiClient.get(`/api/v1/rules/award/${awardId}?${queryString}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Create new rule
   */
  async create(data: RuleFormData): Promise<ApiResponse<Rule>> {
    try {
      const response = await apiClient.post('/api/v1/rules', data);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Update rule
   */
  async update(id: number, data: Partial<RuleFormData>): Promise<ApiResponse<Rule>> {
    try {
      const response = await apiClient.put(`/api/v1/rules/${id}`, data);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Delete rule
   */
  async delete(id: number): Promise<ApiResponse> {
    try {
      const response = await apiClient.delete(`/api/v1/rules/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get rule statistics
   */
  async getStats(): Promise<ApiResponse> {
    try {
      const response = await apiClient.get('/api/v1/rules/stats/overview');
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  }
};

// ============================================================================
// Employees API
// ============================================================================

export const employeesApi = {
  /**
   * Get all employees with pagination and filtering
   */
  async getAll(params: QueryParams = {}): Promise<PaginatedResponse<Employee>> {
    try {
      const queryString = buildQueryString(params);
      const response = await apiClient.get(`/api/v1/employees?${queryString}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get employee by ID
   */
  async getById(id: number): Promise<ApiResponse<Employee>> {
    try {
      const response = await apiClient.get(`/api/v1/employees/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get employees by classification ID
   */
  async getByClassificationId(classificationId: number, params: QueryParams = {}): Promise<PaginatedResponse<Employee>> {
    try {
      const queryString = buildQueryString(params);
      const response = await apiClient.get(`/api/v1/employees/classification/${classificationId}?${queryString}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Create new employee
   */
  async create(data: EmployeeFormData): Promise<ApiResponse<Employee>> {
    try {
      const response = await apiClient.post('/api/v1/employees', data);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Update employee
   */
  async update(id: number, data: Partial<EmployeeFormData>): Promise<ApiResponse<Employee>> {
    try {
      const response = await apiClient.put(`/api/v1/employees/${id}`, data);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Delete employee
   */
  async delete(id: number): Promise<ApiResponse> {
    try {
      const response = await apiClient.delete(`/api/v1/employees/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get employee statistics
   */
  async getStats(): Promise<ApiResponse> {
    try {
      const response = await apiClient.get('/api/v1/employees/stats/overview');
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  }
};

// ============================================================================
// Documents API
// ============================================================================

export const documentsApi = {
  /**
   * Upload PDF document
   */
  async upload(data: DocumentUploadFormData): Promise<ApiResponse<DocumentParsingLog>> {
    try {
      const formData = new FormData();
      formData.append('document', data.file);
      formData.append('title', data.title);
      if (data.description) formData.append('description', data.description);
      if (data.award_id) formData.append('award_id', String(data.award_id));
      
      const response = await apiClient.post('/api/v1/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        },
        timeout: 60000 // 60 seconds for file upload
      });
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get document parsing logs
   */
  async getLogs(params: QueryParams = {}): Promise<PaginatedResponse<DocumentParsingLog>> {
    try {
      const queryString = buildQueryString(params);
      const response = await apiClient.get(`/api/v1/documents/logs?${queryString}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get document parsing log by ID
   */
  async getLogById(id: number): Promise<ApiResponse<DocumentParsingLog>> {
    try {
      const response = await apiClient.get(`/api/v1/documents/logs/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Start parsing document
   */
  async parse(id: number): Promise<ApiResponse> {
    try {
      const response = await apiClient.post(`/api/v1/documents/parse/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Delete document
   */
  async delete(id: number): Promise<ApiResponse> {
    try {
      const response = await apiClient.delete(`/api/v1/documents/${id}`);
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  },
  
  /**
   * Get document statistics
   */
  async getStats(): Promise<ApiResponse> {
    try {
      const response = await apiClient.get('/api/v1/documents/stats/overview');
      return handleResponse(response);
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  }
};

// ============================================================================
// System API
// ============================================================================

export const systemApi = {
  /**
   * Get system statistics
   */
  async getStats(): Promise<ApiResponse<SystemStats>> {
    try {
      const [awardsStats, rulesStats, employeesStats, documentsStats] = await Promise.all([
        awardsApi.getStats(),
        rulesApi.getStats(),
        employeesApi.getStats(),
        documentsApi.getStats()
      ]);
      
      return {
        success: true,
        data: {
          awards: awardsStats.data,
          rules: rulesStats.data,
          employees: employeesStats.data,
          documents: documentsStats.data
        },
        message: 'System statistics retrieved successfully',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return handleError(error as AxiosError<ErrorResponse>);
    }
  }
};

// ============================================================================
// Export API client for custom requests
// ============================================================================

export { apiClient };
export default {
  health: healthApi,
  awards: awardsApi,
  rules: rulesApi,
  employees: employeesApi,
  documents: documentsApi,
  system: systemApi
};