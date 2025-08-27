// Environment validation utilities
// 遵循Linux之父的设计哲学：早期验证，快速失败

import { logger } from './logger';

// Required environment variables
const REQUIRED_ENV_VARS = [
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USER'
];

// Optional environment variables with defaults
const OPTIONAL_ENV_VARS = {
  PORT: '3001',
  NODE_ENV: 'development',
  API_PREFIX: '/api/v1',
  JWT_SECRET: 'default-jwt-secret-change-in-production',
  JWT_EXPIRES_IN: '24h',
  UPLOAD_DIR: './uploads',
  MAX_FILE_SIZE: '10485760',
  ALLOWED_FILE_TYPES: 'application/pdf',
  PDF_PARSING_TIMEOUT: '30000',
  MAX_CONCURRENT_PARSING: '3',
  LOG_LEVEL: 'info',
  RATE_LIMIT_WINDOW_MS: '900000',
  RATE_LIMIT_MAX_REQUESTS: '100',
  CORS_ORIGIN: 'http://localhost:3000',
  BCRYPT_ROUNDS: '12',
  HEALTH_CHECK_INTERVAL: '30000',
  METRICS_ENABLED: 'true'
};

/**
 * Validate required environment variables
 */
export function validateEnvironment(): void {
  const missingVars: string[] = [];
  const warnings: string[] = [];

  // Check required variables
  for (const varName of REQUIRED_ENV_VARS) {
    if (!process.env[varName]) {
      missingVars.push(varName);
    }
  }

  // Set defaults for optional variables
  for (const [varName, defaultValue] of Object.entries(OPTIONAL_ENV_VARS)) {
    if (!process.env[varName]) {
      process.env[varName] = defaultValue;
      if (varName === 'JWT_SECRET' && defaultValue === 'default-jwt-secret-change-in-production') {
        warnings.push(`${varName} is using default value. Change this in production!`);
      }
    }
  }

  // Log warnings
  if (warnings.length > 0) {
    warnings.forEach(warning => logger.warn(`Environment Warning: ${warning}`));
  }

  // Fail if required variables are missing
  if (missingVars.length > 0) {
    const errorMessage = `Missing required environment variables: ${missingVars.join(', ')}`;
    logger.error(errorMessage);
    logger.error('Please check your .env file or environment configuration');
    throw new Error(errorMessage);
  }

  // Validate specific formats
  validateSpecificFormats();

  logger.info('Environment validation completed successfully');
}

/**
 * Validate specific environment variable formats
 */
function validateSpecificFormats(): void {
  const errors: string[] = [];

  // Validate PORT
  const port = parseInt(process.env.PORT || '3001');
  if (isNaN(port) || port < 1 || port > 65535) {
    errors.push('PORT must be a valid port number (1-65535)');
  }

  // Validate DB_PORT
  const dbPort = parseInt(process.env.DB_PORT || '5432');
  if (isNaN(dbPort) || dbPort < 1 || dbPort > 65535) {
    errors.push('DB_PORT must be a valid port number (1-65535)');
  }

  // Validate NODE_ENV
  const validNodeEnvs = ['development', 'test', 'production'];
  if (!validNodeEnvs.includes(process.env.NODE_ENV || 'development')) {
    errors.push(`NODE_ENV must be one of: ${validNodeEnvs.join(', ')}`);
  }

  // Validate MAX_FILE_SIZE
  const maxFileSize = parseInt(process.env.MAX_FILE_SIZE || '10485760');
  if (isNaN(maxFileSize) || maxFileSize < 1024) {
    errors.push('MAX_FILE_SIZE must be a valid number (minimum 1024 bytes)');
  }

  // Validate PDF_PARSING_TIMEOUT
  const pdfTimeout = parseInt(process.env.PDF_PARSING_TIMEOUT || '30000');
  if (isNaN(pdfTimeout) || pdfTimeout < 1000) {
    errors.push('PDF_PARSING_TIMEOUT must be a valid number (minimum 1000ms)');
  }

  // Validate MAX_CONCURRENT_PARSING
  const maxConcurrent = parseInt(process.env.MAX_CONCURRENT_PARSING || '3');
  if (isNaN(maxConcurrent) || maxConcurrent < 1 || maxConcurrent > 10) {
    errors.push('MAX_CONCURRENT_PARSING must be a number between 1 and 10');
  }

  // Validate LOG_LEVEL
  const validLogLevels = ['error', 'warn', 'info', 'http', 'debug'];
  if (!validLogLevels.includes(process.env.LOG_LEVEL || 'info')) {
    errors.push(`LOG_LEVEL must be one of: ${validLogLevels.join(', ')}`);
  }

  // Validate BCRYPT_ROUNDS
  const bcryptRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
  if (isNaN(bcryptRounds) || bcryptRounds < 8 || bcryptRounds > 15) {
    errors.push('BCRYPT_ROUNDS must be a number between 8 and 15');
  }

  // Validate CORS_ORIGIN format (basic URL validation)
  const corsOrigin = process.env.CORS_ORIGIN || 'http://localhost:3000';
  if (!corsOrigin.match(/^https?:\/\/.+/)) {
    errors.push('CORS_ORIGIN must be a valid URL starting with http:// or https://');
  }

  // Validate boolean values
  const booleanVars = ['DB_SSL', 'METRICS_ENABLED'];
  for (const varName of booleanVars) {
    const value = process.env[varName];
    if (value && !['true', 'false'].includes(value.toLowerCase())) {
      errors.push(`${varName} must be 'true' or 'false'`);
    }
  }

  if (errors.length > 0) {
    const errorMessage = `Environment validation errors:\n${errors.join('\n')}`;
    logger.error(errorMessage);
    throw new Error(errorMessage);
  }
}

/**
 * Get validated environment configuration
 */
export function getConfig() {
  return {
    server: {
      port: parseInt(process.env.PORT || '3001'),
      nodeEnv: process.env.NODE_ENV || 'development',
      apiPrefix: process.env.API_PREFIX || '/api/v1'
    },
    database: {
      host: process.env.DB_HOST!,
      port: parseInt(process.env.DB_PORT || '5432'),
      name: process.env.DB_NAME!,
      user: process.env.DB_USER!,
      password: process.env.DB_PASSWORD!,
      ssl: process.env.DB_SSL === 'true'
    },
    jwt: {
      secret: process.env.JWT_SECRET!,
      expiresIn: process.env.JWT_EXPIRES_IN || '24h'
    },
    upload: {
      dir: process.env.UPLOAD_DIR || './uploads',
      maxFileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760'),
      allowedTypes: (process.env.ALLOWED_FILE_TYPES || 'application/pdf').split(',')
    },
    pdf: {
      timeout: parseInt(process.env.PDF_PARSING_TIMEOUT || '30000'),
      maxConcurrent: parseInt(process.env.MAX_CONCURRENT_PARSING || '3')
    },
    logging: {
      level: process.env.LOG_LEVEL || 'info'
    },
    rateLimit: {
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
      maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100')
    },
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000'
    },
    security: {
      bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || '12'),
      sessionSecret: process.env.SESSION_SECRET
    },
    monitoring: {
      healthCheckInterval: parseInt(process.env.HEALTH_CHECK_INTERVAL || '30000'),
      metricsEnabled: process.env.METRICS_ENABLED === 'true'
    }
  };
}

/**
 * Validate request data schemas
 */
export function validateRequestData<T>(data: any, schema: any): T {
  // This is a placeholder for request validation
  // In a real implementation, you might use libraries like Joi, Yup, or Zod
  // For now, we'll do basic validation
  
  if (!data) {
    throw new Error('Request data is required');
  }
  
  return data as T;
}

/**
 * Validate file upload
 */
export function validateFileUpload(file: any): void {
  const config = getConfig();
  
  if (!file) {
    throw new Error('File is required');
  }
  
  if (file.size > config.upload.maxFileSize) {
    throw new Error(`File size exceeds maximum allowed size of ${config.upload.maxFileSize} bytes`);
  }
  
  if (!config.upload.allowedTypes.includes(file.mimetype)) {
    throw new Error(`File type ${file.mimetype} is not allowed. Allowed types: ${config.upload.allowedTypes.join(', ')}`);
  }
}

export default {
  validateEnvironment,
  getConfig,
  validateRequestData,
  validateFileUpload
};