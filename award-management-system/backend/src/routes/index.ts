// Routes configuration
// 遵循Linux之父的设计哲学：模块化路由，清晰的API结构

import { Router } from 'express';
import healthController from '../controllers/healthController';
import awardController from '../controllers/awardController';
import ruleController from '../controllers/ruleController';
import employeeController from '../controllers/employeeController';
import documentController from '../controllers/documentController';
import parsingPreviewRoutes from './parsingPreview';
import enhancedParsingPreviewRoutes from './enhancedParsingPreview';
import { logger } from '../utils/logger';

const router = Router();

// API version prefix
const API_VERSION = '/api/v1';

// Health check routes (no version prefix for monitoring)
router.use('/health', healthController);

// API routes with version prefix
router.use(`${API_VERSION}/awards`, awardController);
router.use(`${API_VERSION}/rules`, ruleController);
router.use(`${API_VERSION}/employees`, employeeController);
router.use(`${API_VERSION}/documents`, documentController);
router.use(`${API_VERSION}/parsing-preview`, parsingPreviewRoutes);
router.use(`${API_VERSION}/enhanced-parsing-preview`, enhancedParsingPreviewRoutes);

// API documentation route
router.get(`${API_VERSION}`, (req, res) => {
  res.json({
    name: 'Award Management System API',
    version: '1.0.0',
    description: 'RESTful API for managing Fair Work Commission awards, rules, and employee data',
    endpoints: {
      health: {
        'GET /health': 'Basic health check',
        'GET /health/detailed': 'Detailed system health',
        'GET /health/ready': 'Kubernetes readiness probe',
        'GET /health/live': 'Kubernetes liveness probe',
        'GET /health/metrics': 'Basic system metrics'
      },
      awards: {
        'GET /api/v1/awards': 'Get all awards (with pagination, filtering, sorting)',
        'GET /api/v1/awards/:id': 'Get award by ID (with classifications and rules)',
        'POST /api/v1/awards': 'Create new award',
        'PUT /api/v1/awards/:id': 'Update award',
        'DELETE /api/v1/awards/:id': 'Delete award',
        'GET /api/v1/awards/stats/overview': 'Get award statistics'
      },
      rules: {
        'GET /api/v1/rules': 'Get all rules (with pagination, filtering, sorting)',
        'GET /api/v1/rules/:id': 'Get rule by ID (with conditions)',
        'POST /api/v1/rules': 'Create new rule',
        'PUT /api/v1/rules/:id': 'Update rule',
        'DELETE /api/v1/rules/:id': 'Delete rule',
        'GET /api/v1/rules/award/:awardId': 'Get rules by award ID',
        'GET /api/v1/rules/stats/overview': 'Get rule statistics'
      },
      employees: {
        'GET /api/v1/employees': 'Get all employees (with pagination, filtering, sorting)',
        'GET /api/v1/employees/:id': 'Get employee by ID (with classification and leave entitlements)',
        'POST /api/v1/employees': 'Create new employee',
        'PUT /api/v1/employees/:id': 'Update employee',
        'DELETE /api/v1/employees/:id': 'Delete employee',
        'GET /api/v1/employees/classification/:classificationId': 'Get employees by classification',
        'GET /api/v1/employees/stats/overview': 'Get employee statistics'
      },
      documents: {
        'POST /api/v1/documents/upload': 'Upload PDF document',
        'GET /api/v1/documents/logs': 'Get document parsing logs (with pagination, filtering, sorting)',
        'GET /api/v1/documents/logs/:id': 'Get document parsing log by ID',
        'POST /api/v1/documents/parse/:id': 'Start parsing uploaded document',
        'DELETE /api/v1/documents/:id': 'Delete document and its log',
        'GET /api/v1/documents/stats/overview': 'Get document statistics'
      },
      'parsing-preview': {
        'POST /api/v1/parsing-preview/sessions': 'Create parsing preview session',
        'GET /api/v1/parsing-preview/sessions/:sessionToken': 'Get parsing session details',
        'GET /api/v1/parsing-preview/sessions/:sessionToken/stats': 'Get session statistics',
        'PUT /api/v1/parsing-preview/sessions/:sessionToken/items/:itemType/:itemId': 'Update pending item',
        'POST /api/v1/parsing-preview/sessions/:sessionToken/batch': 'Batch operations on items',
        'POST /api/v1/parsing-preview/sessions/:sessionToken/confirm': 'Confirm and save session data',
        'POST /api/v1/parsing-preview/sessions/:sessionToken/cancel': 'Cancel parsing session'
      }
    },
    features: {
      pagination: 'All list endpoints support ?page=1&limit=10',
      filtering: 'Most endpoints support query parameter filtering',
      sorting: 'Most endpoints support ?sortBy=field&sortOrder=asc|desc',
      search: 'Text search available on relevant endpoints with ?search=term',
      fileUpload: 'PDF document upload with validation and parsing',
      healthChecks: 'Comprehensive health monitoring for production deployment'
    },
    philosophy: 'Built following Linux philosophy: Do one thing and do it well, with simple and composable components'
  });
});

// Log route registration
logger.info('API routes registered:', {
  version: API_VERSION,
  routes: {
    health: '/health/*',
    awards: `${API_VERSION}/awards/*`,
    rules: `${API_VERSION}/rules/*`,
    employees: `${API_VERSION}/employees/*`,
    documents: `${API_VERSION}/documents/*`,
    'parsing-preview': `${API_VERSION}/parsing-preview/*`
  }
});

export default router;