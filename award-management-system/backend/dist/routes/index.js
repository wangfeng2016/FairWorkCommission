"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const healthController_1 = __importDefault(require("../controllers/healthController"));
const awardController_1 = __importDefault(require("../controllers/awardController"));
const employeeController_1 = __importDefault(require("../controllers/employeeController"));
const documentController_1 = __importDefault(require("../controllers/documentController"));
const enhancedParsingPreview_1 = __importDefault(require("./enhancedParsingPreview"));
const logger_1 = require("../utils/logger");
const router = (0, express_1.Router)();
const API_VERSION = '/api/v1';
router.use('/health', healthController_1.default);
router.use(`${API_VERSION}/awards`, awardController_1.default);
router.use(`${API_VERSION}/employees`, employeeController_1.default);
router.use(`${API_VERSION}/documents`, documentController_1.default);
router.use(`${API_VERSION}/enhanced-parsing-preview`, enhancedParsingPreview_1.default);
router.get(`${API_VERSION}`, (req, res) => {
    res.json({
        name: 'Award Management System API',
        version: '1.0.0',
        description: 'RESTful API for managing Fair Work Commission awards and employee data',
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
                'GET /api/v1/awards/:id': 'Get award by ID (with classifications)',
                'POST /api/v1/awards': 'Create new award',
                'PUT /api/v1/awards/:id': 'Update award',
                'DELETE /api/v1/awards/:id': 'Delete award',
                'GET /api/v1/awards/stats/overview': 'Get award statistics'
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
logger_1.logger.info('API routes registered:', {
    version: API_VERSION,
    routes: {
        health: '/health/*',
        awards: `${API_VERSION}/awards/*`,
        employees: `${API_VERSION}/employees/*`,
        documents: `${API_VERSION}/documents/*`,
        'parsing-preview': `${API_VERSION}/parsing-preview/*`
    }
});
exports.default = router;
//# sourceMappingURL=index.js.map