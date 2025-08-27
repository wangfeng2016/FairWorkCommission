// Main Application Component
// 应用程序的根组件，配置路由、主题、全局状态和错误边界

import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { ConfigProvider, App as AntdApp, theme } from 'antd';
import { ErrorBoundary } from 'react-error-boundary';
import enUS from 'antd/locale/en_US';

// Store
import { useThemeStore, useUIStore } from '@/store';

// Components
import Layout from '@/components/Layout';
import ErrorFallback from '@/components/ErrorFallback';
import LoadingSpinner from '@/components/LoadingSpinner';
import NotificationProvider from '@/components/NotificationProvider';

// Pages
import Dashboard from '@/pages/Dashboard';
import Awards from '@/pages/Awards';
import AwardDetail from '@/pages/Awards/AwardDetail';
import Rules from '@/pages/Rules';
import RuleDetail from '@/pages/Rules/RuleDetail';
import Employees from '@/pages/Employees';
import EmployeeDetail from '@/pages/Employees/EmployeeDetail';
import Documents from '@/pages/Documents';
import DocumentDetail from '@/pages/Documents/DocumentDetail';
import ParsingPreview from '@/pages/ParsingPreview';
import EnhancedParsingPreview from '@/pages/EnhancedParsingPreview';
import Settings from '@/pages/Settings';
import NotFound from '@/pages/NotFound';

// Styles
import '@/styles/globals.css';
import '@/styles/antd-overrides.css';

// ============================================================================
// Query Client Configuration
// ============================================================================

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error: any) => {
        // Don't retry on 4xx errors
        if (error?.response?.status >= 400 && error?.response?.status < 500) {
          return false;
        }
        // Retry up to 3 times for other errors
        return failureCount < 3;
      },
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
      refetchOnReconnect: true
    },
    mutations: {
      retry: false
    }
  }
});

// ============================================================================
// Theme Configuration
// ============================================================================

const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { theme: currentTheme, primaryColor, compactMode } = useThemeStore();
  
  const antdTheme = {
    algorithm: currentTheme === 'dark' ? theme.darkAlgorithm : theme.defaultAlgorithm,
    token: {
      colorPrimary: primaryColor,
      borderRadius: 6,
      fontSize: compactMode ? 13 : 14,
      sizeStep: compactMode ? 3 : 4,
      sizeUnit: compactMode ? 3 : 4
    },
    components: {
      Layout: {
        headerBg: currentTheme === 'dark' ? '#001529' : '#ffffff',
        siderBg: currentTheme === 'dark' ? '#001529' : '#ffffff',
        bodyBg: currentTheme === 'dark' ? '#141414' : '#f5f5f5'
      },
      Menu: {
        itemBg: 'transparent',
        subMenuItemBg: 'transparent'
      },
      Card: {
        paddingLG: compactMode ? 16 : 24
      },
      Table: {
        cellPaddingBlock: compactMode ? 8 : 12
      }
    }
  };
  
  return (
    <ConfigProvider
      theme={antdTheme}
      locale={enUS}
      componentSize={compactMode ? 'small' : 'middle'}
    >
      <AntdApp>
        {children}
      </AntdApp>
    </ConfigProvider>
  );
};

// ============================================================================
// Error Boundary Handler
// ============================================================================

const handleError = (error: Error, errorInfo: { componentStack: string }) => {
  console.error('Application Error:', error);
  console.error('Component Stack:', errorInfo.componentStack);
  
  // You can send error to logging service here
  // logErrorToService(error, errorInfo);
};

// ============================================================================
// App Routes
// ============================================================================

const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Dashboard */}
      <Route path="/" element={<Dashboard />} />
      <Route path="/dashboard" element={<Navigate to="/" replace />} />
      
      {/* Awards */}
      <Route path="/awards" element={<Awards />} />
      <Route path="/awards/:id" element={<AwardDetail />} />
      
      {/* Rules */}
      <Route path="/rules" element={<Rules />} />
      <Route path="/rules/:id" element={<RuleDetail />} />
      
      {/* Employees */}
      <Route path="/employees" element={<Employees />} />
      <Route path="/employees/:id" element={<EmployeeDetail />} />
      
      {/* Documents */}
      <Route path="/documents" element={<Documents />} />
      <Route path="/documents/:id" element={<DocumentDetail />} />
      
      {/* Parsing Preview */}
      <Route path="/parsing-preview/:sessionId" element={<ParsingPreview />} />
      
      {/* Enhanced Parsing Preview */}
      <Route path="/enhanced-parsing-preview/:sessionId" element={<EnhancedParsingPreview />} />
      
      {/* Settings */}
      <Route path="/settings" element={<Settings />} />
      
      {/* 404 */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

// ============================================================================
// Loading Handler
// ============================================================================

const LoadingHandler: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { loading } = useUIStore();
  
  return (
    <>
      {loading && <LoadingSpinner />}
      {children}
    </>
  );
};

// ============================================================================
// App Initialization
// ============================================================================

const AppInitializer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setTheme } = useThemeStore();
  
  useEffect(() => {
    // Initialize theme based on system preference
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleThemeChange = (e: MediaQueryListEvent) => {
      if (!localStorage.getItem('theme-store')) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    
    // Set initial theme if not stored
    if (!localStorage.getItem('theme-store')) {
      setTheme(mediaQuery.matches ? 'dark' : 'light');
    }
    
    mediaQuery.addEventListener('change', handleThemeChange);
    
    return () => {
      mediaQuery.removeEventListener('change', handleThemeChange);
    };
  }, [setTheme]);
  
  useEffect(() => {
    // Set document title
    document.title = 'Award Management System - Fair Work Commission';
    
    // Set meta description
    const metaDescription = document.querySelector('meta[name="description"]');
    if (metaDescription) {
      metaDescription.setAttribute('content', 'Comprehensive award management system for Fair Work Commission');
    }
  }, []);
  
  return <>{children}</>;
};

// ============================================================================
// Main App Component
// ============================================================================

const App: React.FC = () => {
  return (
    <ErrorBoundary
      FallbackComponent={ErrorFallback}
      onError={handleError}
      onReset={() => window.location.reload()}
    >
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AppInitializer>
            <Router>
              <NotificationProvider>
                <LoadingHandler>
                  <Layout>
                    <AppRoutes />
                  </Layout>
                </LoadingHandler>
              </NotificationProvider>
            </Router>
          </AppInitializer>
        </ThemeProvider>
        
        {/* React Query DevTools - only in development */}
        {import.meta.env.DEV && (
          <ReactQueryDevtools
            initialIsOpen={false}
            position="bottom-right"
          />
        )}
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;