// Health check controller
// 遵循Linux之父的设计哲学：简洁的健康检查，快速响应

import { Router, Request, Response } from 'express';
import { checkDatabaseHealth, getDatabaseStats } from '../utils/database';
import { logger } from '../utils/logger';
import { successResponse } from '../utils/errorHandlers';
import { asyncHandler } from '../utils/errorHandlers';
import fs from 'fs';
import path from 'path';
import os from 'os';

const router = Router();

// Basic health check
router.get('/', asyncHandler(async (req: Request, res: Response) => {
  const healthCheck = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0'
  };

  successResponse(res, healthCheck, 'Service is healthy');
}));

// Detailed health check
router.get('/detailed', asyncHandler(async (req: Request, res: Response) => {
  const startTime = Date.now();
  
  // Check database health
  const dbHealth = await checkDatabaseHealth();
  
  // Check file system
  const uploadsDir = path.join(__dirname, '../../uploads');
  const uploadsExists = fs.existsSync(uploadsDir);
  
  // Check memory usage
  const memoryUsage = process.memoryUsage();
  const systemMemory = {
    total: os.totalmem(),
    free: os.freemem(),
    used: os.totalmem() - os.freemem()
  };
  
  // Check CPU usage
  const cpuUsage = process.cpuUsage();
  const loadAverage = os.loadavg();
  
  const healthCheck = {
    status: dbHealth.status === 'healthy' && uploadsExists ? 'healthy' : 'unhealthy',
    timestamp: new Date().toISOString(),
    responseTime: Date.now() - startTime,
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    system: {
      platform: os.platform(),
      arch: os.arch(),
      nodeVersion: process.version,
      hostname: os.hostname()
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
        rss: Math.round(memoryUsage.rss / 1024 / 1024), // MB
        heapTotal: Math.round(memoryUsage.heapTotal / 1024 / 1024), // MB
        heapUsed: Math.round(memoryUsage.heapUsed / 1024 / 1024), // MB
        external: Math.round(memoryUsage.external / 1024 / 1024) // MB
      },
      system: {
        total: Math.round(systemMemory.total / 1024 / 1024), // MB
        free: Math.round(systemMemory.free / 1024 / 1024), // MB
        used: Math.round(systemMemory.used / 1024 / 1024) // MB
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

// Database health check
router.get('/database', asyncHandler(async (req: Request, res: Response) => {
  const dbHealth = await checkDatabaseHealth();
  const dbStats = await getDatabaseStats();
  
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

// Readiness probe (for Kubernetes)
router.get('/ready', asyncHandler(async (req: Request, res: Response) => {
  try {
    // Check if all critical services are ready
    const dbHealth = await checkDatabaseHealth();
    
    if (dbHealth.status !== 'healthy') {
      return res.status(503).json({
        success: false,
        message: 'Service not ready - database unhealthy',
        timestamp: new Date().toISOString()
      });
    }
    
    // Check if uploads directory exists
    const uploadsDir = path.join(__dirname, '../../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    
    successResponse(res, { ready: true }, 'Service is ready');
  } catch (error) {
    logger.error('Readiness check failed:', error);
    res.status(503).json({
      success: false,
      message: 'Service not ready',
      timestamp: new Date().toISOString()
    });
  }
}));

// Liveness probe (for Kubernetes)
router.get('/live', asyncHandler(async (req: Request, res: Response) => {
  // Simple liveness check - if we can respond, we're alive
  successResponse(res, { alive: true }, 'Service is alive');
}));

// Metrics endpoint (basic)
router.get('/metrics', asyncHandler(async (req: Request, res: Response) => {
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
    eventLoop: {
      // Add event loop lag if needed
    }
  };
  
  successResponse(res, metrics, 'Metrics retrieved successfully');
}));

export default router;