// Database connection utilities
// 遵循Linux之父的设计哲学：简洁、可靠、无过度抽象

import knex, { Knex } from 'knex';
import { logger } from './logger';

// Import knex configuration
const knexConfig = require('../../knexfile');

// Get environment
const environment = process.env.NODE_ENV || 'development';

// Create database instance
export const db: Knex = knex(knexConfig[environment]);

/**
 * Test database connection
 */
export async function connectDatabase(): Promise<void> {
  try {
    // Test the connection
    await db.raw('SELECT 1+1 as result');
    logger.info(`Database connected successfully (${environment})`);
  } catch (error) {
    logger.error('Database connection failed:', error);
    throw error;
  }
}

/**
 * Close database connection
 */
export async function disconnectDatabase(): Promise<void> {
  try {
    await db.destroy();
    logger.info('Database connection closed');
  } catch (error) {
    logger.error('Error closing database connection:', error);
    throw error;
  }
}

/**
 * Run database migrations
 */
export async function runMigrations(): Promise<void> {
  try {
    logger.info('Running database migrations...');
    await db.migrate.latest();
    logger.info('Database migrations completed successfully');
  } catch (error) {
    logger.error('Database migration failed:', error);
    throw error;
  }
}

/**
 * Rollback database migrations
 */
export async function rollbackMigrations(): Promise<void> {
  try {
    logger.info('Rolling back database migrations...');
    await db.migrate.rollback();
    logger.info('Database migrations rolled back successfully');
  } catch (error) {
    logger.error('Database migration rollback failed:', error);
    throw error;
  }
}

/**
 * Run database seeds
 */
export async function runSeeds(): Promise<void> {
  try {
    logger.info('Running database seeds...');
    await db.seed.run();
    logger.info('Database seeds completed successfully');
  } catch (error) {
    logger.error('Database seeding failed:', error);
    throw error;
  }
}

/**
 * Check database health
 */
export async function checkDatabaseHealth(): Promise<{
  status: 'healthy' | 'unhealthy';
  latency: number;
  error?: string;
}> {
  const startTime = Date.now();
  
  try {
    await db.raw('SELECT 1');
    const latency = Date.now() - startTime;
    
    return {
      status: 'healthy',
      latency
    };
  } catch (error) {
    const latency = Date.now() - startTime;
    
    return {
      status: 'unhealthy',
      latency,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

/**
 * Transaction wrapper for database operations
 */
export async function withTransaction<T>(
  callback: (trx: Knex.Transaction) => Promise<T>
): Promise<T> {
  const trx = await db.transaction();
  
  try {
    const result = await callback(trx);
    await trx.commit();
    return result;
  } catch (error) {
    await trx.rollback();
    throw error;
  }
}

/**
 * Get database statistics
 */
export async function getDatabaseStats(): Promise<{
  totalConnections: number;
  activeConnections: number;
  idleConnections: number;
  version: string;
}> {
  try {
    const [versionResult] = await db.raw('SELECT version()');
    const version = versionResult.version;
    
    // Get connection pool stats
    const pool = (db as any).client.pool;
    
    return {
      totalConnections: pool.numUsed() + pool.numFree(),
      activeConnections: pool.numUsed(),
      idleConnections: pool.numFree(),
      version
    };
  } catch (error) {
    logger.error('Failed to get database stats:', error);
    throw error;
  }
}

// Export default database instance
export default db;