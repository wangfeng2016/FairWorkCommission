// Global State Management with Zustand
// 遵循简洁的状态管理模式，避免过度复杂的状态结构

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import {
  Award,
  Classification,
  Rule,
  Employee,
  DocumentParsingLog,
  UIState,
  NavigationState,
  ThemeState,
  SystemStats,
  User
} from '../types';

// ============================================================================
// UI State Store
// ============================================================================

interface UIStore extends UIState {
  // Actions
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  showNotification: (type: 'success' | 'error' | 'warning' | 'info', message: string) => void;
  hideNotification: () => void;
}

export const useUIStore = create<UIStore>()(
  devtools(
    immer((set) => ({
      // Initial state
      loading: false,
      error: null,
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      notification: null,
      
      // Actions
      setLoading: (loading) => set((state) => {
        state.loading = loading;
      }),
      
      setError: (error) => set((state) => {
        state.error = error;
        state.loading = false;
      }),
      
      clearError: () => set((state) => {
        state.error = null;
      }),
      
      setSidebarCollapsed: (collapsed) => set((state) => {
        state.sidebarCollapsed = collapsed;
      }),
      
      setMobileMenuOpen: (open) => set((state) => {
        state.mobileMenuOpen = open;
      }),
      
      showNotification: (type, message) => set((state) => {
        state.notification = {
          type,
          message,
          timestamp: Date.now()
        };
      }),
      
      hideNotification: () => set((state) => {
        state.notification = null;
      })
    })),
    { name: 'ui-store' }
  )
);

// ============================================================================
// Navigation State Store
// ============================================================================

interface NavigationStore extends NavigationState {
  // Actions
  setCurrentPage: (page: string) => void;
  setBreadcrumbs: (breadcrumbs: Array<{ title: string; path?: string }>) => void;
  addBreadcrumb: (breadcrumb: { title: string; path?: string }) => void;
  setPageTitle: (title: string) => void;
}

export const useNavigationStore = create<NavigationStore>()(
  devtools(
    immer((set) => ({
      // Initial state
      currentPage: 'dashboard',
      breadcrumbs: [{ title: 'Dashboard', path: '/' }],
      pageTitle: 'Award Management System',
      
      // Actions
      setCurrentPage: (page) => set((state) => {
        state.currentPage = page;
      }),
      
      setBreadcrumbs: (breadcrumbs) => set((state) => {
        state.breadcrumbs = breadcrumbs;
      }),
      
      addBreadcrumb: (breadcrumb) => set((state) => {
        state.breadcrumbs.push(breadcrumb);
      }),
      
      setPageTitle: (title) => set((state) => {
        state.pageTitle = title;
      })
    })),
    { name: 'navigation-store' }
  )
);

// ============================================================================
// Theme State Store
// ============================================================================

interface ThemeStore extends ThemeState {
  // Actions
  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;
  setPrimaryColor: (color: string) => void;
  setCompactMode: (compact: boolean) => void;
}

export const useThemeStore = create<ThemeStore>()(
  devtools(
    persist(
      immer((set) => ({
        // Initial state
        theme: 'light',
        primaryColor: '#1890ff',
        compactMode: false,
        
        // Actions
        toggleTheme: () => set((state) => {
          state.theme = state.theme === 'light' ? 'dark' : 'light';
        }),
        
        setTheme: (theme) => set((state) => {
          state.theme = theme;
        }),
        
        setPrimaryColor: (color) => set((state) => {
          state.primaryColor = color;
        }),
        
        setCompactMode: (compact) => set((state) => {
          state.compactMode = compact;
        })
      })),
      {
        name: 'theme-store',
        partialize: (state) => ({
          theme: state.theme,
          primaryColor: state.primaryColor,
          compactMode: state.compactMode
        })
      }
    ),
    { name: 'theme-store' }
  )
);

// ============================================================================
// Auth State Store
// ============================================================================

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
}

interface AuthStore extends AuthState {
  // Actions
  login: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
  setToken: (token: string) => void;
}

export const useAuthStore = create<AuthStore>()(
  devtools(
    persist(
      immer((set) => ({
        // Initial state
        user: null,
        isAuthenticated: false,
        token: null,
        
        // Actions
        login: (user, token) => set((state) => {
          state.user = user;
          state.token = token;
          state.isAuthenticated = true;
        }),
        
        logout: () => set((state) => {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
        }),
        
        updateUser: (userData) => set((state) => {
          if (state.user) {
            Object.assign(state.user, userData);
          }
        }),
        
        setToken: (token) => set((state) => {
          state.token = token;
        })
      })),
      {
        name: 'auth-store',
        partialize: (state) => ({
          user: state.user,
          token: state.token,
          isAuthenticated: state.isAuthenticated
        })
      }
    ),
    { name: 'auth-store' }
  )
);

// ============================================================================
// Data Cache Store
// ============================================================================

interface DataCacheState {
  awards: Award[];
  classifications: Classification[];
  rules: Rule[];
  employees: Employee[];
  documents: DocumentParsingLog[];
  systemStats: SystemStats | null;
  lastUpdated: {
    awards: number | null;
    classifications: number | null;
    rules: number | null;
    employees: number | null;
    documents: number | null;
    systemStats: number | null;
  };
}

interface DataCacheStore extends DataCacheState {
  // Actions
  setAwards: (awards: Award[]) => void;
  addAward: (award: Award) => void;
  updateAward: (id: number, award: Partial<Award>) => void;
  removeAward: (id: number) => void;
  
  setClassifications: (classifications: Classification[]) => void;
  addClassification: (classification: Classification) => void;
  updateClassification: (id: number, classification: Partial<Classification>) => void;
  removeClassification: (id: number) => void;
  
  setRules: (rules: Rule[]) => void;
  addRule: (rule: Rule) => void;
  updateRule: (id: number, rule: Partial<Rule>) => void;
  removeRule: (id: number) => void;
  
  setEmployees: (employees: Employee[]) => void;
  addEmployee: (employee: Employee) => void;
  updateEmployee: (id: number, employee: Partial<Employee>) => void;
  removeEmployee: (id: number) => void;
  
  setDocuments: (documents: DocumentParsingLog[]) => void;
  addDocument: (document: DocumentParsingLog) => void;
  updateDocument: (id: number, document: Partial<DocumentParsingLog>) => void;
  removeDocument: (id: number) => void;
  
  setSystemStats: (stats: SystemStats) => void;
  
  clearCache: () => void;
  isCacheValid: (type: keyof DataCacheState['lastUpdated'], maxAge?: number) => boolean;
}

const CACHE_MAX_AGE = 5 * 60 * 1000; // 5 minutes

export const useDataCacheStore = create<DataCacheStore>()(
  devtools(
    immer((set, get) => ({
      // Initial state
      awards: [],
      classifications: [],
      rules: [],
      employees: [],
      documents: [],
      systemStats: null,
      lastUpdated: {
        awards: null,
        classifications: null,
        rules: null,
        employees: null,
        documents: null,
        systemStats: null
      },
      
      // Awards actions
      setAwards: (awards) => set((state) => {
        state.awards = awards;
        state.lastUpdated.awards = Date.now();
      }),
      
      addAward: (award) => set((state) => {
        state.awards.push(award);
        state.lastUpdated.awards = Date.now();
      }),
      
      updateAward: (id, award) => set((state) => {
        const index = state.awards.findIndex(a => a.id === id);
        if (index !== -1) {
          Object.assign(state.awards[index], award);
          state.lastUpdated.awards = Date.now();
        }
      }),
      
      removeAward: (id) => set((state) => {
        state.awards = state.awards.filter(a => a.id !== id);
        state.lastUpdated.awards = Date.now();
      }),
      
      // Classifications actions
      setClassifications: (classifications) => set((state) => {
        state.classifications = classifications;
        state.lastUpdated.classifications = Date.now();
      }),
      
      addClassification: (classification) => set((state) => {
        state.classifications.push(classification);
        state.lastUpdated.classifications = Date.now();
      }),
      
      updateClassification: (id, classification) => set((state) => {
        const index = state.classifications.findIndex(c => c.id === id);
        if (index !== -1) {
          Object.assign(state.classifications[index], classification);
          state.lastUpdated.classifications = Date.now();
        }
      }),
      
      removeClassification: (id) => set((state) => {
        state.classifications = state.classifications.filter(c => c.id !== id);
        state.lastUpdated.classifications = Date.now();
      }),
      
      // Rules actions
      setRules: (rules) => set((state) => {
        state.rules = rules;
        state.lastUpdated.rules = Date.now();
      }),
      
      addRule: (rule) => set((state) => {
        state.rules.push(rule);
        state.lastUpdated.rules = Date.now();
      }),
      
      updateRule: (id, rule) => set((state) => {
        const index = state.rules.findIndex(r => r.id === id);
        if (index !== -1) {
          Object.assign(state.rules[index], rule);
          state.lastUpdated.rules = Date.now();
        }
      }),
      
      removeRule: (id) => set((state) => {
        state.rules = state.rules.filter(r => r.id !== id);
        state.lastUpdated.rules = Date.now();
      }),
      
      // Employees actions
      setEmployees: (employees) => set((state) => {
        state.employees = employees;
        state.lastUpdated.employees = Date.now();
      }),
      
      addEmployee: (employee) => set((state) => {
        state.employees.push(employee);
        state.lastUpdated.employees = Date.now();
      }),
      
      updateEmployee: (id, employee) => set((state) => {
        const index = state.employees.findIndex(e => e.id === id);
        if (index !== -1) {
          Object.assign(state.employees[index], employee);
          state.lastUpdated.employees = Date.now();
        }
      }),
      
      removeEmployee: (id) => set((state) => {
        state.employees = state.employees.filter(e => e.id !== id);
        state.lastUpdated.employees = Date.now();
      }),
      
      // Documents actions
      setDocuments: (documents) => set((state) => {
        state.documents = documents;
        state.lastUpdated.documents = Date.now();
      }),
      
      addDocument: (document) => set((state) => {
        state.documents.push(document);
        state.lastUpdated.documents = Date.now();
      }),
      
      updateDocument: (id, document) => set((state) => {
        const index = state.documents.findIndex(d => d.id === id);
        if (index !== -1) {
          Object.assign(state.documents[index], document);
          state.lastUpdated.documents = Date.now();
        }
      }),
      
      removeDocument: (id) => set((state) => {
        state.documents = state.documents.filter(d => d.id !== id);
        state.lastUpdated.documents = Date.now();
      }),
      
      // System stats actions
      setSystemStats: (stats) => set((state) => {
        state.systemStats = stats;
        state.lastUpdated.systemStats = Date.now();
      }),
      
      // Utility actions
      clearCache: () => set((state) => {
        state.awards = [];
        state.classifications = [];
        state.rules = [];
        state.employees = [];
        state.documents = [];
        state.systemStats = null;
        state.lastUpdated = {
          awards: null,
          classifications: null,
          rules: null,
          employees: null,
          documents: null,
          systemStats: null
        };
      }),
      
      isCacheValid: (type, maxAge = CACHE_MAX_AGE) => {
        const lastUpdated = get().lastUpdated[type];
        if (!lastUpdated) return false;
        return Date.now() - lastUpdated < maxAge;
      }
    })),
    { name: 'data-cache-store' }
  )
);

// ============================================================================
// Combined Store Hook
// ============================================================================

export const useAppStore = () => ({
  ui: useUIStore(),
  navigation: useNavigationStore(),
  theme: useThemeStore(),
  auth: useAuthStore(),
  dataCache: useDataCacheStore()
});

// ============================================================================
// Store Selectors
// ============================================================================

// UI Selectors
export const useLoading = () => useUIStore(state => state.loading);
export const useError = () => useUIStore(state => state.error);
export const useNotification = () => useUIStore(state => state.notification);
export const useSidebarCollapsed = () => useUIStore(state => state.sidebarCollapsed);

// Navigation Selectors
export const useCurrentPage = () => useNavigationStore(state => state.currentPage);
export const useBreadcrumbs = () => useNavigationStore(state => state.breadcrumbs);
export const usePageTitle = () => useNavigationStore(state => state.pageTitle);

// Theme Selectors
export const useTheme = () => useThemeStore(state => state.theme);
export const usePrimaryColor = () => useThemeStore(state => state.primaryColor);
export const useCompactMode = () => useThemeStore(state => state.compactMode);

// Auth Selectors
export const useUser = () => useAuthStore(state => state.user);
export const useIsAuthenticated = () => useAuthStore(state => state.isAuthenticated);
export const useToken = () => useAuthStore(state => state.token);

// Data Cache Selectors
export const useAwards = () => useDataCacheStore(state => state.awards);
export const useClassifications = () => useDataCacheStore(state => state.classifications);
export const useRules = () => useDataCacheStore(state => state.rules);
export const useEmployees = () => useDataCacheStore(state => state.employees);
export const useDocuments = () => useDataCacheStore(state => state.documents);
export const useSystemStats = () => useDataCacheStore(state => state.systemStats);