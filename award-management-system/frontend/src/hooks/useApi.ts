// React Query Hooks for API Data Management
// 提供统一的数据获取、缓存和同步机制

import React from 'react';
import { useQuery, useMutation, useQueryClient, UseQueryOptions, UseMutationOptions } from '@tanstack/react-query';
import {
  Award,
  Rule,
  Employee,
  DocumentParsingLog,
  QueryParams,
  AwardFormData,
  RuleFormData,
  EmployeeFormData,
  DocumentUploadFormData,
  ApiResponse,
  PaginatedResponse,
  SystemStats
} from '../types';
import api from '../services/api';
import { useUIStore, useDataCacheStore } from '../store';

// ============================================================================
// Query Keys Factory
// ============================================================================

export const queryKeys = {
  // Health
  health: ['health'] as const,
  healthDetailed: ['health', 'detailed'] as const,
  
  // Awards
  awards: ['awards'] as const,
  awardsList: (params?: QueryParams) => ['awards', 'list', params] as const,
  awardsDetail: (id: number) => ['awards', 'detail', id] as const,
  awardsStats: ['awards', 'stats'] as const,
  
  // Rules
  rules: ['rules'] as const,
  rulesList: (params?: QueryParams) => ['rules', 'list', params] as const,
  rulesDetail: (id: number) => ['rules', 'detail', id] as const,
  rulesByAward: (awardId: number, params?: QueryParams) => ['rules', 'byAward', awardId, params] as const,
  rulesStats: ['rules', 'stats'] as const,
  
  // Employees
  employees: ['employees'] as const,
  employeesList: (params?: QueryParams) => ['employees', 'list', params] as const,
  employeesDetail: (id: number) => ['employees', 'detail', id] as const,
  employeesByClassification: (classificationId: number, params?: QueryParams) => ['employees', 'byClassification', classificationId, params] as const,
  employeesStats: ['employees', 'stats'] as const,
  
  // Documents
  documents: ['documents'] as const,
  documentsList: (params?: QueryParams) => ['documents', 'list', params] as const,
  documentsDetail: (id: number) => ['documents', 'detail', id] as const,
  documentsStats: ['documents', 'stats'] as const,
  
  // System
  systemStats: ['system', 'stats'] as const
};

// ============================================================================
// Health Check Hooks
// ============================================================================

export const useHealthCheck = (options?: UseQueryOptions<ApiResponse>) => {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: () => api.health.check(),
    staleTime: 30000, // 30 seconds
    ...options
  });
};

export const useDetailedHealthCheck = (options?: UseQueryOptions<ApiResponse>) => {
  return useQuery({
    queryKey: queryKeys.healthDetailed,
    queryFn: () => api.health.detailed(),
    staleTime: 60000, // 1 minute
    ...options
  });
};

// ============================================================================
// Awards Hooks
// ============================================================================

export const useAwards = (params?: QueryParams, options?: UseQueryOptions<PaginatedResponse<Award>>) => {
  const { setError } = useUIStore();
  const { setAwards } = useDataCacheStore();
  
  const result = useQuery({
    queryKey: queryKeys.awardsList(params),
    queryFn: () => api.awards.getAll(params),
    staleTime: 300000, // 5 minutes
    ...options
  });
  
  // Handle success and error using useEffect
  React.useEffect(() => {
    if (result.data) {
      setAwards(result.data.data);
    }
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.data, result.error, setAwards, setError]);
  
  return result;
};

export const useAward = (id: number, options?: UseQueryOptions<ApiResponse<Award>>) => {
  const { setError } = useUIStore();
  
  const result = useQuery({
    queryKey: queryKeys.awardsDetail(id),
    queryFn: () => api.awards.getById(id),
    enabled: !!id,
    staleTime: 300000, // 5 minutes
    ...options
  });
  
  // Handle error using useEffect
  React.useEffect(() => {
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.error, setError]);
  
  return result;
};

export const useAwardsStats = (options?: UseQueryOptions<ApiResponse>) => {
  return useQuery({
    queryKey: queryKeys.awardsStats,
    queryFn: () => api.awards.getStats(),
    staleTime: 300000, // 5 minutes
    ...options
  });
};

export const useCreateAward = (options?: UseMutationOptions<ApiResponse<Award>, Error, AwardFormData>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { addAward } = useDataCacheStore();
  
  return useMutation({
    mutationFn: (data: AwardFormData) => api.awards.create(data),
    onSuccess: (data) => {
      // Invalidate and refetch awards list
      queryClient.invalidateQueries({ queryKey: queryKeys.awards });
      queryClient.invalidateQueries({ queryKey: queryKeys.awardsStats });
      
      // Update cache
      addAward(data.data);
      
      showNotification('success', 'Award created successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to create award');
    },
    ...options
  });
};

export const useUpdateAward = (options?: UseMutationOptions<ApiResponse<Award>, Error, { id: number; data: Partial<AwardFormData> }>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { updateAward } = useDataCacheStore();
  
  return useMutation({
    mutationFn: ({ id, data }) => api.awards.update(id, data),
    onSuccess: (data, variables) => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.awards });
      queryClient.invalidateQueries({ queryKey: queryKeys.awardsDetail(variables.id) });
      
      // Update cache
      updateAward(variables.id, data.data);
      
      showNotification('success', 'Award updated successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to update award');
    },
    ...options
  });
};

export const useDeleteAward = (options?: UseMutationOptions<ApiResponse, Error, number>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { removeAward } = useDataCacheStore();
  
  return useMutation({
    mutationFn: (id: number) => api.awards.delete(id),
    onSuccess: (_, id) => {
      // Invalidate and refetch
      queryClient.invalidateQueries({ queryKey: queryKeys.awards });
      queryClient.invalidateQueries({ queryKey: queryKeys.awardsStats });
      
      // Update cache
      removeAward(id);
      
      showNotification('success', 'Award deleted successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to delete award');
    },
    ...options
  });
};

// ============================================================================
// Rules Hooks
// ============================================================================

export const useRules = (params?: QueryParams, options?: UseQueryOptions<PaginatedResponse<Rule>>) => {
  const { setError } = useUIStore();
  const { setRules } = useDataCacheStore();
  
  const result = useQuery({
    queryKey: queryKeys.rulesList(params),
    queryFn: () => api.rules.getAll(params),
    staleTime: 300000, // 5 minutes
    ...options
  });
  
  // Handle success and error using useEffect
  React.useEffect(() => {
    if (result.data) {
      setRules(result.data.data);
    }
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.data, result.error, setRules, setError]);
  
  return result;
};

export const useRule = (id: number, options?: UseQueryOptions<ApiResponse<Rule>>) => {
  const { setError } = useUIStore();
  
  const result = useQuery({
    queryKey: queryKeys.rulesDetail(id),
    queryFn: () => api.rules.getById(id),
    enabled: !!id,
    staleTime: 300000, // 5 minutes
    ...options
  });
  
  // Handle error using useEffect
  React.useEffect(() => {
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.error, setError]);
  
  return result;
};

export const useRulesByAward = (awardId: number, params?: QueryParams, options?: UseQueryOptions<PaginatedResponse<Rule>>) => {
  const { setError } = useUIStore();
  
  const result = useQuery({
    queryKey: queryKeys.rulesByAward(awardId, params),
    queryFn: () => api.rules.getByAwardId(awardId, params),
    enabled: !!awardId,
    staleTime: 300000, // 5 minutes
    ...options
  });
  
  // Handle error using useEffect
  React.useEffect(() => {
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.error, setError]);
  
  return result;
};

export const useCreateRule = (options?: UseMutationOptions<ApiResponse<Rule>, Error, RuleFormData>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { addRule } = useDataCacheStore();
  
  return useMutation({
    mutationFn: (data: RuleFormData) => api.rules.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rules });
      queryClient.invalidateQueries({ queryKey: queryKeys.rulesStats });
      
      addRule(data.data);
      showNotification('success', 'Rule created successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to create rule');
    },
    ...options
  });
};

export const useUpdateRule = (options?: UseMutationOptions<ApiResponse<Rule>, Error, { id: number; data: Partial<RuleFormData> }>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { updateRule } = useDataCacheStore();
  
  return useMutation({
    mutationFn: ({ id, data }) => api.rules.update(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rules });
      queryClient.invalidateQueries({ queryKey: queryKeys.rulesDetail(variables.id) });
      
      updateRule(variables.id, data.data);
      showNotification('success', 'Rule updated successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to update rule');
    },
    ...options
  });
};

export const useDeleteRule = (options?: UseMutationOptions<ApiResponse, Error, number>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { removeRule } = useDataCacheStore();
  
  return useMutation({
    mutationFn: (id: number) => api.rules.delete(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.rules });
      queryClient.invalidateQueries({ queryKey: queryKeys.rulesStats });
      
      removeRule(id);
      showNotification('success', 'Rule deleted successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to delete rule');
    },
    ...options
  });
};

// ============================================================================
// Employees Hooks
// ============================================================================

export const useEmployees = (params?: QueryParams, options?: UseQueryOptions<PaginatedResponse<Employee>>) => {
  const { setError } = useUIStore();
  const { setEmployees } = useDataCacheStore();
  
  const result = useQuery({
    queryKey: queryKeys.employeesList(params),
    queryFn: () => api.employees.getAll(params),
    staleTime: 300000, // 5 minutes
    ...options
  });
  
  // Handle success and error using useEffect
  React.useEffect(() => {
    if (result.data) {
      setEmployees(result.data.data);
    }
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.data, result.error, setEmployees, setError]);
  
  return result;
};

export const useEmployee = (id: number, options?: UseQueryOptions<ApiResponse<Employee>>) => {
  const { setError } = useUIStore();
  
  const result = useQuery({
    queryKey: queryKeys.employeesDetail(id),
    queryFn: () => api.employees.getById(id),
    enabled: !!id,
    staleTime: 300000, // 5 minutes
    ...options
  });
  
  // Handle error using useEffect
  React.useEffect(() => {
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.error, setError]);
  
  return result;
};

export const useCreateEmployee = (options?: UseMutationOptions<ApiResponse<Employee>, Error, EmployeeFormData>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { addEmployee } = useDataCacheStore();
  
  return useMutation({
    mutationFn: (data: EmployeeFormData) => api.employees.create(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.employees });
      queryClient.invalidateQueries({ queryKey: queryKeys.employeesStats });
      
      addEmployee(data.data);
      showNotification('success', 'Employee created successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to create employee');
    },
    ...options
  });
};

export const useUpdateEmployee = (options?: UseMutationOptions<ApiResponse<Employee>, Error, { id: number; data: Partial<EmployeeFormData> }>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { updateEmployee } = useDataCacheStore();
  
  return useMutation({
    mutationFn: ({ id, data }) => api.employees.update(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.employees });
      queryClient.invalidateQueries({ queryKey: queryKeys.employeesDetail(variables.id) });
      
      updateEmployee(variables.id, data.data);
      showNotification('success', 'Employee updated successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to update employee');
    },
    ...options
  });
};

export const useDeleteEmployee = (options?: UseMutationOptions<ApiResponse, Error, number>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { removeEmployee } = useDataCacheStore();
  
  return useMutation({
    mutationFn: (id: number) => api.employees.delete(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.employees });
      queryClient.invalidateQueries({ queryKey: queryKeys.employeesStats });
      
      removeEmployee(id);
      showNotification('success', 'Employee deleted successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to delete employee');
    },
    ...options
  });
};

// ============================================================================
// Documents Hooks
// ============================================================================

export const useDocuments = (params?: QueryParams, options?: UseQueryOptions<PaginatedResponse<DocumentParsingLog>>) => {
  const { setError } = useUIStore();
  const { setDocuments } = useDataCacheStore();
  
  const result = useQuery({
    queryKey: queryKeys.documentsList(params),
    queryFn: () => api.documents.getLogs(params),
    staleTime: 60000, // 1 minute (documents change more frequently)
    ...options
  });
  
  // Handle success and error using useEffect
  React.useEffect(() => {
    if (result.data) {
      setDocuments(result.data.data);
    }
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.data, result.error, setDocuments, setError]);
  
  return result;
};

export const useDocument = (id: number, options?: UseQueryOptions<ApiResponse<DocumentParsingLog>>) => {
  const { setError } = useUIStore();
  
  const result = useQuery({
    queryKey: queryKeys.documentsDetail(id),
    queryFn: () => api.documents.getLogById(id),
    enabled: !!id,
    staleTime: 60000, // 1 minute
    ...options
  });
  
  // Handle error using useEffect
  React.useEffect(() => {
    if (result.error) {
      setError(result.error.message);
    }
  }, [result.error, setError]);
  
  return result;
};

export const useUploadDocument = (options?: UseMutationOptions<ApiResponse<DocumentParsingLog>, Error, DocumentUploadFormData>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { addDocument } = useDataCacheStore();
  
  return useMutation({
    mutationFn: (data: DocumentUploadFormData) => api.documents.upload(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents });
      queryClient.invalidateQueries({ queryKey: queryKeys.documentsStats });
      
      addDocument(data.data);
      showNotification('success', 'Document uploaded successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to upload document');
    },
    ...options
  });
};

export const useParseDocument = (options?: UseMutationOptions<ApiResponse, Error, number>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  
  return useMutation({
    mutationFn: (id: number) => api.documents.parse(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents });
      queryClient.invalidateQueries({ queryKey: queryKeys.documentsDetail(id) });
      
      showNotification('success', 'Document parsing started');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to start document parsing');
    },
    ...options
  });
};

export const useDeleteDocument = (options?: UseMutationOptions<ApiResponse, Error, number>) => {
  const queryClient = useQueryClient();
  const { setError, showNotification } = useUIStore();
  const { removeDocument } = useDataCacheStore();
  
  return useMutation({
    mutationFn: (id: number) => api.documents.delete(id),
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.documents });
      queryClient.invalidateQueries({ queryKey: queryKeys.documentsStats });
      
      removeDocument(id);
      showNotification('success', 'Document deleted successfully');
    },
    onError: (error: Error) => {
      setError(error.message);
      showNotification('error', 'Failed to delete document');
    },
    ...options
  });
};

// ============================================================================
// System Hooks
// ============================================================================

export const useSystemStats = (options?: UseQueryOptions<ApiResponse<SystemStats>>) => {
  const { setSystemStats } = useDataCacheStore();
  
  const result = useQuery({
    queryKey: queryKeys.systemStats,
    queryFn: () => api.system.getStats(),
    staleTime: 300000, // 5 minutes
    ...options
  });
  
  // Handle success using useEffect
  React.useEffect(() => {
    if (result.data) {
      setSystemStats(result.data.data);
    }
  }, [result.data, setSystemStats]);
  
  return result;
};

// ============================================================================
// Utility Hooks
// ============================================================================

/**
 * Hook to prefetch data for better UX
 */
export const usePrefetchData = () => {
  const queryClient = useQueryClient();
  
  const prefetchAwards = (params?: QueryParams) => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.awardsList(params),
      queryFn: () => api.awards.getAll(params),
      staleTime: 300000
    });
  };
  
  const prefetchRules = (params?: QueryParams) => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.rulesList(params),
      queryFn: () => api.rules.getAll(params),
      staleTime: 300000
    });
  };
  
  const prefetchEmployees = (params?: QueryParams) => {
    queryClient.prefetchQuery({
      queryKey: queryKeys.employeesList(params),
      queryFn: () => api.employees.getAll(params),
      staleTime: 300000
    });
  };
  
  return {
    prefetchAwards,
    prefetchRules,
    prefetchEmployees
  };
};

/**
 * Hook to invalidate all queries (useful for refresh)
 */
export const useInvalidateAll = () => {
  const queryClient = useQueryClient();
  
  return () => {
    queryClient.invalidateQueries();
  };
};