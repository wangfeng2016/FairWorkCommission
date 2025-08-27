// Enhanced Parsing Hook for Award Management System
// 管理增强解析功能的React Hook

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  EnhancedPDFParsingResult,
  EnhancedParsingSession,
  EnhancedSessionData,
  EnhancedBatchOperation,
  EnhancedConfirmationResult,
  EnhancedSessionStats,
  EnhancedFilterOptions,
  EnhancedSearchOptions,
  EnhancedPendingItem,
  EnhancedPendingAward,
  EnhancedPendingClassification,
  EnhancedPendingPayComponent,
  EnhancedPendingLeaveEntitlement,
  EnhancedPendingTable
} from '../types/enhanced';
import {
  EnhancedPDFParsingService,
  EnhancedParsingPreviewService
} from '../services/enhancedApiService';

// ============================================================================
// Hook State Interfaces
// ============================================================================

interface ParseState {
  isLoading: boolean;
  error: string | null;
  result: EnhancedPDFParsingResult | null;
  progress: number;
}

interface SessionState {
  isLoading: boolean;
  error: string | null;
  session: EnhancedParsingSession | null;
  data: EnhancedSessionData | null;
  stats: EnhancedSessionStats | null;
}

interface OperationState {
  isLoading: boolean;
  error: string | null;
  lastOperation: string | null;
}

interface SelectionState {
  selectedItems: {
    award: number[];
    classification: number[];
    payComponent: number[];
    leaveEntitlement: number[];
    table: number[];
  };
  selectAll: {
    award: boolean;
    classification: boolean;
    payComponent: boolean;
    leaveEntitlement: boolean;
    table: boolean;
  };
}

// ============================================================================
// Main Hook
// ============================================================================

export function useEnhancedParsing() {
  // State management
  const [parseState, setParseState] = useState<ParseState>({
    isLoading: false,
    error: null,
    result: null,
    progress: 0
  });

  const [sessionState, setSessionState] = useState<SessionState>({
    isLoading: false,
    error: null,
    session: null,
    data: null,
    stats: null
  });

  const [operationState, setOperationState] = useState<OperationState>({
    isLoading: false,
    error: null,
    lastOperation: null
  });

  const [selectionState, setSelectionState] = useState<SelectionState>({
    selectedItems: {
      award: [],
      classification: [],
      payComponent: [],
      leaveEntitlement: [],
      table: []
    },
    selectAll: {
      award: false,
      classification: false,
      payComponent: false,
      leaveEntitlement: false,
      table: false
    }
  });

  const [filters, setFilters] = useState<EnhancedFilterOptions>({});
  const [searchOptions, setSearchOptions] = useState<EnhancedSearchOptions>({});

  // Refs for cleanup
  const abortControllerRef = useRef<AbortController | null>(null);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // ============================================================================
  // PDF Parsing Functions
  // ============================================================================

  const parsePDFDocument = useCallback(async (
    file: File,
    options?: {
      extractTables?: boolean;
      confidenceThreshold?: number;
      enableRuleEngine?: boolean;
    }
  ) => {
    try {
      setParseState(prev => ({ ...prev, isLoading: true, error: null, progress: 0 }));
      
      // Cancel any existing operation
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      abortControllerRef.current = new AbortController();

      const result = await EnhancedPDFParsingService.parsePDFDocument(file, options);
      
      setParseState({
        isLoading: false,
        error: null,
        result,
        progress: 100
      });

      return result;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'PDF parsing failed';
      setParseState({
        isLoading: false,
        error: errorMessage,
        result: null,
        progress: 0
      });
      throw error;
    }
  }, []);

  const getParsingStatus = useCallback(async (jobId: string) => {
    try {
      const status = await EnhancedPDFParsingService.getParsingStatus(jobId);
      
      setParseState(prev => ({
        ...prev,
        progress: status.progress,
        result: status.result || prev.result,
        error: status.error || null,
        isLoading: status.status === 'processing'
      }));

      return status;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to get parsing status';
      setParseState(prev => ({ ...prev, error: errorMessage }));
      throw error;
    }
  }, []);

  // ============================================================================
  // Session Management Functions
  // ============================================================================

  const createParsingSession = useCallback(async (
    documentId: number,
    parsingResult?: EnhancedPDFParsingResult
  ) => {
    try {
      setSessionState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const result = parsingResult || parseState.result;
      if (!result) {
        throw new Error('No parsing result available');
      }

      const session = await EnhancedParsingPreviewService.createParsingSession(documentId, result);
      
      setSessionState(prev => ({
        ...prev,
        isLoading: false,
        session
      }));

      // Load session data
      await loadSessionData(session.id);

      return session;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to create parsing session';
      setSessionState(prev => ({ ...prev, isLoading: false, error: errorMessage }));
      throw error;
    }
  }, [parseState.result]);

  const loadSessionData = useCallback(async (
    sessionId: number,
    options?: {
      includeRawText?: boolean;
      filters?: EnhancedFilterOptions;
      search?: EnhancedSearchOptions;
    }
  ) => {
    try {
      setSessionState(prev => ({ ...prev, isLoading: true, error: null }));
      
      const mergedOptions = {
        includeRawText: options?.includeRawText,
        filters: { ...filters, ...options?.filters },
        search: { ...searchOptions, ...options?.search }
      };

      const [data, stats] = await Promise.all([
        EnhancedParsingPreviewService.getParsingSession(sessionId, mergedOptions),
        EnhancedParsingPreviewService.getSessionStats(sessionId)
      ]);
      
      setSessionState(prev => ({
        ...prev,
        isLoading: false,
        data,
        stats
      }));

      return { data, stats };
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to load session data';
      setSessionState(prev => ({ ...prev, isLoading: false, error: errorMessage }));
      throw error;
    }
  }, [filters, searchOptions]);

  const refreshSessionData = useCallback(() => {
    if (sessionState.session?.id) {
      return loadSessionData(sessionState.session.id);
    }
  }, [sessionState.session?.id, loadSessionData]);

  // ============================================================================
  // Item Management Functions
  // ============================================================================

  const updatePendingItem = useCallback(async (
    itemType: 'award' | 'classification' | 'payComponent' | 'leaveEntitlement' | 'table',
    itemId: number,
    updates: any
  ) => {
    if (!sessionState.session?.id) {
      throw new Error('No active session');
    }

    try {
      setOperationState({ isLoading: true, error: null, lastOperation: 'update' });
      
      await EnhancedParsingPreviewService.updatePendingItem(
        sessionState.session.id,
        itemType,
        itemId,
        updates
      );
      
      setOperationState({ isLoading: false, error: null, lastOperation: 'update' });
      
      // Refresh session data
      await refreshSessionData();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to update item';
      setOperationState({ isLoading: false, error: errorMessage, lastOperation: 'update' });
      throw error;
    }
  }, [sessionState.session?.id, refreshSessionData]);

  const batchOperation = useCallback(async (operation: EnhancedBatchOperation) => {
    if (!sessionState.session?.id) {
      throw new Error('No active session');
    }

    try {
      setOperationState({ isLoading: true, error: null, lastOperation: 'batch' });
      
      const result = await EnhancedParsingPreviewService.batchOperation(
        sessionState.session.id,
        operation
      );
      
      setOperationState({ isLoading: false, error: null, lastOperation: 'batch' });
      
      // Clear selections after batch operation
      clearAllSelections();
      
      // Refresh session data
      await refreshSessionData();

      return result;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Batch operation failed';
      setOperationState({ isLoading: false, error: errorMessage, lastOperation: 'batch' });
      throw error;
    }
  }, [sessionState.session?.id, refreshSessionData]);

  const confirmParsingSession = useCallback(async (options?: {
    autoConfirmHighConfidence?: boolean;
    confidenceThreshold?: number;
  }) => {
    if (!sessionState.session?.id) {
      throw new Error('No active session');
    }

    try {
      setOperationState({ isLoading: true, error: null, lastOperation: 'confirm' });
      
      const result = await EnhancedParsingPreviewService.confirmParsingSession(
        sessionState.session.id,
        options
      );
      
      setOperationState({ isLoading: false, error: null, lastOperation: 'confirm' });
      
      return result;
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to confirm session';
      setOperationState({ isLoading: false, error: errorMessage, lastOperation: 'confirm' });
      throw error;
    }
  }, [sessionState.session?.id]);

  const cancelParsingSession = useCallback(async () => {
    if (!sessionState.session?.id) {
      throw new Error('No active session');
    }

    try {
      setOperationState({ isLoading: true, error: null, lastOperation: 'cancel' });
      
      await EnhancedParsingPreviewService.cancelParsingSession(sessionState.session.id);
      
      // Clear session state
      setSessionState({
        isLoading: false,
        error: null,
        session: null,
        data: null,
        stats: null
      });
      
      setOperationState({ isLoading: false, error: null, lastOperation: 'cancel' });
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to cancel session';
      setOperationState({ isLoading: false, error: errorMessage, lastOperation: 'cancel' });
      throw error;
    }
  }, [sessionState.session?.id]);

  // ============================================================================
  // Selection Management Functions
  // ============================================================================

  const toggleItemSelection = useCallback((
    itemType: keyof SelectionState['selectedItems'],
    itemId: number
  ) => {
    setSelectionState(prev => {
      const currentSelection = prev.selectedItems[itemType];
      const isSelected = currentSelection.includes(itemId);
      
      const newSelection = isSelected
        ? currentSelection.filter(id => id !== itemId)
        : [...currentSelection, itemId];
      
      return {
        ...prev,
        selectedItems: {
          ...prev.selectedItems,
          [itemType]: newSelection
        }
      };
    });
  }, []);

  const toggleSelectAll = useCallback((
    itemType: keyof SelectionState['selectedItems']
  ) => {
    setSelectionState(prev => {
      const isSelectingAll = !prev.selectAll[itemType];
      let allItemIds: number[] = [];
      
      if (isSelectingAll && sessionState.data) {
        switch (itemType) {
          case 'award':
            allItemIds = [sessionState.data.award.id];
            break;
          case 'classification':
            allItemIds = sessionState.data.classifications.map(item => item.id);
            break;
          case 'payComponent':
            allItemIds = sessionState.data.payComponents.map(item => item.id);
            break;
          case 'leaveEntitlement':
            allItemIds = sessionState.data.leaveEntitlements.map(item => item.id);
            break;
          case 'table':
            allItemIds = sessionState.data.tables.map(item => parseInt(item.id));
            break;
        }
      }
      
      return {
        ...prev,
        selectedItems: {
          ...prev.selectedItems,
          [itemType]: allItemIds
        },
        selectAll: {
          ...prev.selectAll,
          [itemType]: isSelectingAll
        }
      };
    });
  }, [sessionState.data]);

  const clearAllSelections = useCallback(() => {
    setSelectionState({
      selectedItems: {
        award: [],
        classification: [],
        payComponent: [],
        leaveEntitlement: [],
        table: []
      },
      selectAll: {
        award: false,
        classification: false,
        payComponent: false,
        leaveEntitlement: false,
        table: false
      }
    });
  }, []);

  const getSelectedItemsCount = useCallback(() => {
    return Object.values(selectionState.selectedItems).reduce(
      (total, items) => total + items.length,
      0
    );
  }, [selectionState.selectedItems]);

  // ============================================================================
  // Filter and Search Functions
  // ============================================================================

  const updateFilters = useCallback((newFilters: Partial<EnhancedFilterOptions>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  const updateSearchOptions = useCallback((newSearch: Partial<EnhancedSearchOptions>) => {
    setSearchOptions(prev => ({ ...prev, ...newSearch }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters({});
  }, []);

  const clearSearch = useCallback(() => {
    setSearchOptions({});
  }, []);

  // ============================================================================
  // Utility Functions
  // ============================================================================

  const resetParseState = useCallback(() => {
    setParseState({
      isLoading: false,
      error: null,
      result: null,
      progress: 0
    });
  }, []);

  const resetSessionState = useCallback(() => {
    setSessionState({
      isLoading: false,
      error: null,
      session: null,
      data: null,
      stats: null
    });
  }, []);

  const resetOperationState = useCallback(() => {
    setOperationState({
      isLoading: false,
      error: null,
      lastOperation: null
    });
  }, []);

  const resetAllState = useCallback(() => {
    resetParseState();
    resetSessionState();
    resetOperationState();
    clearAllSelections();
    clearFilters();
    clearSearch();
  }, [resetParseState, resetSessionState, resetOperationState, clearAllSelections, clearFilters, clearSearch]);

  // ============================================================================
  // Cleanup Effect
  // ============================================================================

  useEffect(() => {
    return () => {
      // Cleanup on unmount
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, []);

  // ============================================================================
  // Auto-refresh Effect
  // ============================================================================

  useEffect(() => {
    if (sessionState.session?.id && sessionState.session.status === 'pending') {
      // Auto-refresh session data every 30 seconds for pending sessions
      const interval = setInterval(() => {
        refreshSessionData();
      }, 30000);
      
      pollingIntervalRef.current = interval;
      
      return () => {
        clearInterval(interval);
      };
    }
  }, [sessionState.session?.id, sessionState.session?.status, refreshSessionData]);

  // ============================================================================
  // Return Hook Interface
  // ============================================================================

  return {
    // State
    parseState,
    sessionState,
    operationState,
    selectionState,
    filters,
    searchOptions,
    
    // PDF Parsing
    parsePDFDocument,
    getParsingStatus,
    
    // Session Management
    createParsingSession,
    loadSessionData,
    refreshSessionData,
    
    // Item Management
    updatePendingItem,
    batchOperation,
    confirmParsingSession,
    cancelParsingSession,
    
    // Selection Management
    toggleItemSelection,
    toggleSelectAll,
    clearAllSelections,
    getSelectedItemsCount,
    
    // Filter and Search
    updateFilters,
    updateSearchOptions,
    clearFilters,
    clearSearch,
    
    // Utility Functions
    resetParseState,
    resetSessionState,
    resetOperationState,
    resetAllState
  };
}

// ============================================================================
// Additional Hooks for Specific Use Cases
// ============================================================================

/**
 * Hook for managing parsing session statistics
 */
export function useEnhancedParsingStats(sessionId?: number) {
  const [stats, setStats] = useState<EnhancedSessionStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    if (!sessionId) return;
    
    try {
      setIsLoading(true);
      setError(null);
      
      const sessionStats = await EnhancedParsingPreviewService.getSessionStats(sessionId);
      setStats(sessionStats);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load statistics');
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return {
    stats,
    isLoading,
    error,
    refresh: loadStats
  };
}

/**
 * Hook for managing item confidence scores
 */
export function useConfidenceAnalysis(sessionData?: EnhancedSessionData) {
  const [analysis, setAnalysis] = useState<{
    overall: number;
    byType: {
      award: number;
      classifications: number;
      payComponents: number;
      leaveEntitlements: number;
      tables: number;
    };
    lowConfidenceItems: {
      type: string;
      id: number;
      confidence: number;
      name: string;
    }[];
  } | null>(null);

  useEffect(() => {
    if (!sessionData) {
      setAnalysis(null);
      return;
    }

    const awardConfidence = sessionData.award.confidenceScore;
    const classificationConfidences = sessionData.classifications.map(c => c.confidenceScore);
    const payComponentConfidences = sessionData.payComponents.map(p => p.confidenceScore);
    const leaveEntitlementConfidences = sessionData.leaveEntitlements.map(l => l.confidenceScore);
    const tableConfidences = sessionData.tables.map(t => t.confidenceScore);

    const allConfidences = [
      awardConfidence,
      ...classificationConfidences,
      ...payComponentConfidences,
      ...leaveEntitlementConfidences,
      ...tableConfidences
    ];

    const overall = allConfidences.reduce((sum, conf) => sum + conf, 0) / allConfidences.length;

    const byType = {
      award: awardConfidence,
      classifications: classificationConfidences.reduce((sum, conf) => sum + conf, 0) / (classificationConfidences.length || 1),
      payComponents: payComponentConfidences.reduce((sum, conf) => sum + conf, 0) / (payComponentConfidences.length || 1),
      leaveEntitlements: leaveEntitlementConfidences.reduce((sum, conf) => sum + conf, 0) / (leaveEntitlementConfidences.length || 1),
      tables: tableConfidences.reduce((sum, conf) => sum + conf, 0) / (tableConfidences.length || 1)
    };

    const lowConfidenceThreshold = 0.7;
    const lowConfidenceItems: any[] = [];

    if (awardConfidence < lowConfidenceThreshold) {
      lowConfidenceItems.push({
        type: 'award',
        id: sessionData.award.id,
        confidence: awardConfidence,
        name: sessionData.award.extractedAwardName || 'Award'
      });
    }

    sessionData.classifications.forEach(item => {
      if (item.confidenceScore < lowConfidenceThreshold) {
        lowConfidenceItems.push({
          type: 'classification',
          id: item.id,
          confidence: item.confidenceScore,
          name: item.extractedTitle || 'Classification'
        });
      }
    });

    sessionData.payComponents.forEach(item => {
      if (item.confidenceScore < lowConfidenceThreshold) {
        lowConfidenceItems.push({
          type: 'payComponent',
          id: item.id,
          confidence: item.confidenceScore,
          name: item.extractedName || 'Pay Component'
        });
      }
    });

    sessionData.leaveEntitlements.forEach(item => {
      if (item.confidenceScore < lowConfidenceThreshold) {
        lowConfidenceItems.push({
          type: 'leaveEntitlement',
          id: item.id,
          confidence: item.confidenceScore,
          name: item.extractedType || 'Leave Entitlement'
        });
      }
    });

    sessionData.tables.forEach(item => {
      if (item.confidenceScore < lowConfidenceThreshold) {
        lowConfidenceItems.push({
          type: 'table',
          id: parseInt(item.id),
          confidence: item.confidenceScore,
          name: item.extractedTitle || 'Table'
        });
      }
    });

    setAnalysis({
      overall,
      byType,
      lowConfidenceItems: lowConfidenceItems.sort((a, b) => a.confidence - b.confidence)
    });
  }, [sessionData]);

  return analysis;
}

export default useEnhancedParsing;