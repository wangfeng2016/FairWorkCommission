"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("../utils/database");
const logger_1 = require("../utils/logger");
const errorHandlers_1 = require("../utils/errorHandlers");
const errorHandlers_2 = require("../utils/errorHandlers");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const router = (0, express_1.Router)();
router.get('/', (0, errorHandlers_2.asyncHandler)(async (req, res) => {
    const healthCheck = {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        version: '1.0.0'
    };
    (0, errorHandlers_1.successResponse)(res, healthCheck, 'Service is healthy');
}));
router.get('/detailed', (0, errorHandlers_2.asyncHandler)(async (req, res) => {
    const startTime = Date.now();
    const dbHealth = await (0, database_1.checkDatabaseHealth)();
    const uploadsDir = path_1.default.join(__dirname, '../../uploads');
    const uploadsExists = fs_1.default.existsSync(uploadsDir);
    const memoryUsage = process.memoryUsage();
    const systemMemory = {
        total: os_1.default.totalmem(),
        free: os_1.default.freemem(),
        used: os_1.default.totalmem() - os_1.default.freemem()
    };
    const cpuUsage = process.cpuUsage();
    const loadAverage = os_1.default.loadavg();
    const healthCheck = {
        status: dbHealth.status === 'healthy' && uploadsExists ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
        responseTime: Date.now() - startTime,
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || 'development',
        version: '1.0.0',
        system: {
            platform: os_1.default.platform(),
            arch: os_1.default.arch(),
            nodeVersion: process.version,
            hostname: os_1.default.hostname()
        },
        database: dbHealth,
        filesystem: {
            uploadsDirectory: {
                exists: uploadsExists,
                path: uploadsDir
            }
        },
        memory: {
            process: {
                rss: Math.round(memoryUsage.rss / 1024 / 1024),
                heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024),
                heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024),
                external: Math.round(memoryUsage.external / 1024 / 1024)
            },
            system: {
                total: Math.round(systemMemory.total / 1024 / 1024),
                free: Math.round(systemMemory.free / 1024 / 1024),
                used: Math.round(systemMemory.used / 1024 / 1024)
            }
        },
        cpu: {
            usage: {
                user: cpuUsage.user,
                system: cpuUsage.system
            },
            loadAverage: loadAverage
        }
    };
    const statusCode = healthCheck.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json({
        success: healthCheck.status === 'healthy',
        message: `Service is ${healthCheck.status}`,
        data: healthCheck,
        timestamp: new Date().toISOString()
    });
}));
router.get('/database', (0, errorHandlers_2.asyncHandler)(async (req, res) => {
    const dbHealth = await (0, database_1.checkDatabaseHealth)();
    const dbStats = await (0, database_1.getDatabaseStats)();
    const result = {
        ...dbHealth,
        stats: dbStats
    };
    const statusCode = dbHealth.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json({
        success: dbHealth.status === 'healthy',
        message: `Database is ${dbHealth.status}`,
        data: result,
        timestamp: new Date().toISOString()
    });
}));
router.get('/ready', (0, errorHandlers_2.asyncHandler)(async (req, res) => {
    try {
        const dbHealth = await (0, database_1.checkDatabaseHealth)();
        if (dbHealth.status !== 'healthy') {
            return res.status(503).json({
                success: false,
                message: 'Service not ready - database unhealthy',
                timestamp: new Date().toISOString()
            });
        }
        const uploadsDir = path_1.default.join(__dirname, '../../uploads');
        if (!fs_1.default.existsSync(uploadsDir)) {
            fs_1.default.mkdirSync(uploadsDir, { recursive: true });
        }
        (0, errorHandlers_1.successResponse)(res, { ready: true }, 'Service is ready');
    }
    catch (error) {
        logger_1.logger.error('Readiness check failed:', error);
        res.status(503).json({
            success: false,
            message: 'Service not ready',
            timestamp: new Date().toISOString()
        });
    }
}));
router.get('/live', (0, errorHandlers_2.asyncHandler)(async (req, res) => {
    (0, errorHandlers_1.successResponse)(res, { alive: true }, 'Service is alive');
}));
router.get('/metrics', (0, errorHandlers_2.asyncHandler)(async (req, res) => {
    const memoryUsage = process.memoryUsage();
    const cpuUsage = process.cpuUsage();
    const metrics = {
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: {
            rss: memoryUsage.rss,
            heapTotal: memoryUsage.heapTotal,
            heapUsed: memoryUsage.heapUsed,
            external: memoryUsage.external
        },
        cpu: {
            user: cpuUsage.user,
            system: cpuUsage.system
        },
        eventLoop: {}
    };
    (0, errorHandlers_1.successResponse)(res, metrics, 'Metrics retrieved successfully');
}));
exports.default = router;
//# sourceMappingURL=healthController.js.map