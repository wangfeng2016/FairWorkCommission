"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.connectDatabase = connectDatabase;
exports.disconnectDatabase = disconnectDatabase;
exports.runMigrations = runMigrations;
exports.rollbackMigrations = rollbackMigrations;
exports.runSeeds = runSeeds;
exports.checkDatabaseHealth = checkDatabaseHealth;
exports.withTransaction = withTransaction;
exports.getDatabaseStats = getDatabaseStats;
const knex_1 = __importDefault(require("knex"));
const logger_1 = require("./logger");
const knexConfig = require('../../knexfile');
const environment = process.env.NODE_ENV || 'development';
exports.db = (0, knex_1.default)(knexConfig[environment]);
async function connectDatabase() {
    try {
        await exports.db.raw('SELECT 1+1 as result');
        logger_1.logger.info(`Database connected successfully (${environment})`);
    }
    catch (error) {
        logger_1.logger.error('Database connection failed:', error);
        throw error;
    }
}
async function disconnectDatabase() {
    try {
        await exports.db.destroy();
        logger_1.logger.info('Database connection closed');
    }
    catch (error) {
        logger_1.logger.error('Error closing database connection:', error);
        throw error;
    }
}
async function runMigrations() {
    try {
        logger_1.logger.info('Running database migrations...');
        await exports.db.migrate.latest();
        logger_1.logger.info('Database migrations completed successfully');
    }
    catch (error) {
        logger_1.logger.error('Database migration failed:', error);
        throw error;
    }
}
async function rollbackMigrations() {
    try {
        logger_1.logger.info('Rolling back database migrations...');
        await exports.db.migrate.rollback();
        logger_1.logger.info('Database migrations rolled back successfully');
    }
    catch (error) {
        logger_1.logger.error('Database migration rollback failed:', error);
        throw error;
    }
}
async function runSeeds() {
    try {
        logger_1.logger.info('Running database seeds...');
        await exports.db.seed.run();
        logger_1.logger.info('Database seeds completed successfully');
    }
    catch (error) {
        logger_1.logger.error('Database seeding failed:', error);
        throw error;
    }
}
async function checkDatabaseHealth() {
    const startTime = Date.now();
    try {
        await exports.db.raw('SELECT 1');
        const latency = Date.now() - startTime;
        return {
            status: 'healthy',
            latency
        };
    }
    catch (error) {
        const latency = Date.now() - startTime;
        return {
            status: 'unhealthy',
            latency,
            error: error instanceof Error ? error.message : 'Unknown error'
        };
    }
}
async function withTransaction(callback) {
    const trx = await exports.db.transaction();
    try {
        const result = await callback(trx);
        await trx.commit();
        return result;
    }
    catch (error) {
        await trx.rollback();
        throw error;
    }
}
async function getDatabaseStats() {
    try {
        const [versionResult] = await exports.db.raw('SELECT version()');
        const version = versionResult.version;
        const pool = exports.db.client.pool;
        return {
            totalConnections: pool.numUsed() + pool.numFree(),
            activeConnections: pool.numUsed(),
            idleConnections: pool.numFree(),
            version
        };
    }
    catch (error) {
        logger_1.logger.error('Failed to get database stats:', error);
        throw error;
    }
}
exports.default = exports.db;
//# sourceMappingURL=database.js.map