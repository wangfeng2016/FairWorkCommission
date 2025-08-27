// Utility functions for the Award Management System

import dayjs from 'dayjs';
import type { ApiError, NotificationAction } from '../types';

// ============================================================================
// Date and Time Utilities
// ============================================================================

/**
 * Format date using dayjs
 */
export const formatDate = (date: string | Date, format = 'DD/MM/YYYY'): string => {
  return dayjs(date).format(format);
};

/**
 * Format datetime using dayjs
 */
export const formatDateTime = (date: string | Date, format = 'DD/MM/YYYY HH:mm'): string => {
  return dayjs(date).format(format);
};

/**
 * Get relative time (e.g., "2 hours ago")
 */
export const getRelativeTime = (date: string | Date): string => {
  return dayjs(date).fromNow();
};

/**
 * Check if date is valid
 */
export const isValidDate = (date: any): boolean => {
  return dayjs(date).isValid();
};

/**
 * Get date range for common periods
 */
export const getDateRange = (period: 'today' | 'yesterday' | 'thisWeek' | 'lastWeek' | 'thisMonth' | 'lastMonth' | 'thisYear'): [string, string] => {
  const now = dayjs();
  
  switch (period) {
    case 'today':
      return [now.startOf('day').toISOString(), now.endOf('day').toISOString()];
    case 'yesterday':
      const yesterday = now.subtract(1, 'day');
      return [yesterday.startOf('day').toISOString(), yesterday.endOf('day').toISOString()];
    case 'thisWeek':
      return [now.startOf('week').toISOString(), now.endOf('week').toISOString()];
    case 'lastWeek':
      const lastWeek = now.subtract(1, 'week');
      return [lastWeek.startOf('week').toISOString(), lastWeek.endOf('week').toISOString()];
    case 'thisMonth':
      return [now.startOf('month').toISOString(), now.endOf('month').toISOString()];
    case 'lastMonth':
      const lastMonth = now.subtract(1, 'month');
      return [lastMonth.startOf('month').toISOString(), lastMonth.endOf('month').toISOString()];
    case 'thisYear':
      return [now.startOf('year').toISOString(), now.endOf('year').toISOString()];
    default:
      return [now.startOf('day').toISOString(), now.endOf('day').toISOString()];
  }
};

// ============================================================================
// String Utilities
// ============================================================================

/**
 * Capitalize first letter of string
 */
export const capitalize = (str: string): string => {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

/**
 * Convert string to title case
 */
export const toTitleCase = (str: string): string => {
  return str.replace(/\w\S*/g, (txt) => 
    txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase()
  );
};

/**
 * Convert camelCase to readable text
 */
export const camelToReadable = (str: string): string => {
  return str
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
};

/**
 * Generate slug from string
 */
export const slugify = (str: string): string => {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
};

/**
 * Truncate string with ellipsis
 */
export const truncate = (str: string, length: number, suffix = '...'): string => {
  if (str.length <= length) return str;
  return str.substring(0, length - suffix.length) + suffix;
};

/**
 * Highlight search terms in text
 */
export const highlightText = (text: string, searchTerm: string): string => {
  if (!searchTerm) return text;
  
  const regex = new RegExp(`(${searchTerm})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
};

// ============================================================================
// Number and Currency Utilities
// ============================================================================

/**
 * Format currency (Australian Dollar)
 */
export const formatCurrency = (amount: number, currency = 'AUD', locale = 'en-AU'): string => {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Format number with thousands separator
 */
export const formatNumber = (num: number, locale = 'en-AU'): string => {
  return new Intl.NumberFormat(locale).format(num);
};

/**
 * Format percentage
 */
export const formatPercentage = (value: number, decimals = 1): string => {
  return `${(value * 100).toFixed(decimals)}%`;
};

/**
 * Round number to specified decimal places
 */
export const roundNumber = (num: number, decimals = 2): number => {
  return Math.round(num * Math.pow(10, decimals)) / Math.pow(10, decimals);
};

/**
 * Calculate percentage change
 */
export const calculatePercentageChange = (oldValue: number, newValue: number): number => {
  if (oldValue === 0) return newValue > 0 ? 100 : 0;
  return ((newValue - oldValue) / oldValue) * 100;
};

// ============================================================================
// File Utilities
// ============================================================================

/**
 * Format file size in human readable format
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Get file extension from filename
 */
export const getFileExtension = (filename: string): string => {
  return filename.slice((filename.lastIndexOf('.') - 1 >>> 0) + 2);
};

/**
 * Check if file type is allowed
 */
export const isAllowedFileType = (filename: string, allowedTypes: string[]): boolean => {
  const extension = getFileExtension(filename).toLowerCase();
  return allowedTypes.some(type => type.toLowerCase().includes(extension));
};

/**
 * Validate file size
 */
export const isValidFileSize = (size: number, maxSize: number): boolean => {
  return size <= maxSize;
};

// ============================================================================
// Array Utilities
// ============================================================================

/**
 * Remove duplicates from array
 */
export const removeDuplicates = <T>(array: T[], key?: keyof T): T[] => {
  if (!key) {
    return [...new Set(array)];
  }
  
  const seen = new Set();
  return array.filter(item => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
};

/**
 * Sort array by key
 */
export const sortBy = <T>(array: T[], key: keyof T, direction: 'asc' | 'desc' = 'asc'): T[] => {
  return [...array].sort((a, b) => {
    const aVal = a[key];
    const bVal = b[key];
    
    if (aVal < bVal) return direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return direction === 'asc' ? 1 : -1;
    return 0;
  });
};

/**
 * Group array by key
 */
export const groupBy = <T>(array: T[], key: keyof T): Record<string, T[]> => {
  return array.reduce((groups, item) => {
    const value = String(item[key]);
    groups[value] = groups[value] || [];
    groups[value].push(item);
    return groups;
  }, {} as Record<string, T[]>);
};

/**
 * Chunk array into smaller arrays
 */
export const chunk = <T>(array: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
};

// ============================================================================
// Object Utilities
// ============================================================================

/**
 * Deep clone object
 */
export const deepClone = <T>(obj: T): T => {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as any;
  if (obj instanceof Array) return obj.map(item => deepClone(item)) as any;
  if (typeof obj === 'object') {
    const clonedObj = {} as any;
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
  return obj;
};

/**
 * Check if object is empty
 */
export const isEmpty = (obj: any): boolean => {
  if (obj == null) return true;
  if (Array.isArray(obj) || typeof obj === 'string') return obj.length === 0;
  if (obj instanceof Map || obj instanceof Set) return obj.size === 0;
  return Object.keys(obj).length === 0;
};

/**
 * Pick specific keys from object
 */
export const pick = <T, K extends keyof T>(obj: T, keys: K[]): Pick<T, K> => {
  const result = {} as Pick<T, K>;
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  return result;
};

/**
 * Omit specific keys from object
 */
export const omit = <T, K extends keyof T>(obj: T, keys: K[]): Omit<T, K> => {
  const result = { ...obj } as any;
  keys.forEach(key => {
    delete result[key];
  });
  return result;
};

// ============================================================================
// Validation Utilities
// ============================================================================

/**
 * Validate email format
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/**
 * Validate phone number (Australian format)
 */
export const isValidPhone = (phone: string): boolean => {
  const phoneRegex = /^(?:\+61|0)[2-478](?:[ -]?\d){8}$/;
  return phoneRegex.test(phone.replace(/\s/g, ''));
};

/**
 * Validate ABN (Australian Business Number)
 */
export const isValidABN = (abn: string): boolean => {
  const abnRegex = /^\d{11}$/;
  if (!abnRegex.test(abn)) return false;
  
  const weights = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];
  const digits = abn.split('').map(Number);
  digits[0] -= 1;
  
  const sum = digits.reduce((acc, digit, index) => acc + digit * weights[index], 0);
  return sum % 89 === 0;
};

/**
 * Validate TFN (Tax File Number)
 */
export const isValidTFN = (tfn: string): boolean => {
  const tfnRegex = /^\d{8,9}$/;
  if (!tfnRegex.test(tfn)) return false;
  
  const weights = [1, 4, 3, 7, 5, 8, 6, 9, 10];
  const digits = tfn.padStart(9, '0').split('').map(Number);
  
  const sum = digits.reduce((acc, digit, index) => acc + digit * weights[index], 0);
  return sum % 11 === 0;
};

// ============================================================================
// URL and Query Utilities
// ============================================================================

/**
 * Build query string from object
 */
export const buildQueryString = (params: Record<string, any>): string => {
  const searchParams = new URLSearchParams();
  
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') {
      if (Array.isArray(value)) {
        value.forEach(item => searchParams.append(key, String(item)));
      } else {
        searchParams.append(key, String(value));
      }
    }
  });
  
  return searchParams.toString();
};

/**
 * Parse query string to object
 */
export const parseQueryString = (queryString: string): Record<string, any> => {
  const params = new URLSearchParams(queryString);
  const result: Record<string, any> = {};
  
  for (const [key, value] of params.entries()) {
    if (result[key]) {
      if (Array.isArray(result[key])) {
        result[key].push(value);
      } else {
        result[key] = [result[key], value];
      }
    } else {
      result[key] = value;
    }
  }
  
  return result;
};

// ============================================================================
// Error Handling Utilities
// ============================================================================

/**
 * Extract error message from various error types
 */
export const getErrorMessage = (error: any): string => {
  if (typeof error === 'string') return error;
  if (error?.message) return error.message;
  if (error?.error) return error.error;
  if (error?.data?.message) return error.data.message;
  if (error?.response?.data?.message) return error.response.data.message;
  return 'An unexpected error occurred';
};

/**
 * Create standardized API error
 */
export const createApiError = (message: string, code?: string, details?: any): ApiError => {
  return {
    message,
    code,
    details,
    timestamp: new Date().toISOString(),
  };
};

// ============================================================================
// Local Storage Utilities
// ============================================================================

/**
 * Safe localStorage getItem with JSON parsing
 */
export const getStorageItem = <T>(key: string, defaultValue?: T): T | null => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue || null;
  } catch (error) {
    console.warn(`Error reading from localStorage key "${key}":`, error);
    return defaultValue || null;
  }
};

/**
 * Safe localStorage setItem with JSON stringification
 */
export const setStorageItem = (key: string, value: any): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Error writing to localStorage key "${key}":`, error);
    return false;
  }
};

/**
 * Remove item from localStorage
 */
export const removeStorageItem = (key: string): boolean => {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`Error removing from localStorage key "${key}":`, error);
    return false;
  }
};

// ============================================================================
// Debounce and Throttle Utilities
// ============================================================================

/**
 * Debounce function
 */
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
};

/**
 * Throttle function
 */
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean;
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
};

// ============================================================================
// Random Utilities
// ============================================================================

/**
 * Generate random ID
 */
export const generateId = (length = 8): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

/**
 * Generate UUID v4
 */
export const generateUUID = (): string => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

// ============================================================================
// Color Utilities
// ============================================================================

/**
 * Generate color from string (for avatars, etc.)
 */
export const stringToColor = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const hue = hash % 360;
  return `hsl(${hue}, 70%, 50%)`;
};

/**
 * Get contrasting text color for background
 */
export const getContrastColor = (backgroundColor: string): string => {
  // Simple implementation - in production, you might want a more sophisticated algorithm
  const hex = backgroundColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  return brightness > 128 ? '#000000' : '#ffffff';
};

// ============================================================================
// Export all utilities
// ============================================================================

export default {
  // Date utilities
  formatDate,
  formatDateTime,
  getRelativeTime,
  isValidDate,
  getDateRange,
  
  // String utilities
  capitalize,
  toTitleCase,
  camelToReadable,
  slugify,
  truncate,
  highlightText,
  
  // Number utilities
  formatCurrency,
  formatNumber,
  formatPercentage,
  roundNumber,
  calculatePercentageChange,
  
  // File utilities
  formatFileSize,
  getFileExtension,
  isAllowedFileType,
  isValidFileSize,
  
  // Array utilities
  removeDuplicates,
  sortBy,
  groupBy,
  chunk,
  
  // Object utilities
  deepClone,
  isEmpty,
  pick,
  omit,
  
  // Validation utilities
  isValidEmail,
  isValidPhone,
  isValidABN,
  isValidTFN,
  
  // URL utilities
  buildQueryString,
  parseQueryString,
  
  // Error utilities
  getErrorMessage,
  createApiError,
  
  // Storage utilities
  getStorageItem,
  setStorageItem,
  removeStorageItem,
  
  // Function utilities
  debounce,
  throttle,
  
  // Random utilities
  generateId,
  generateUUID,
  
  // Color utilities
  stringToColor,
  getContrastColor,
};