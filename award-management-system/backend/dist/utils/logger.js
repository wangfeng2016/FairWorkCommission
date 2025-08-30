"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = void 0;
exports.createRequestLogger = createRequestLogger;
exports.logPerformance = logPerformance;
exports.logDatabaseQuery = logDatabaseQuery;
exports.logSecurityEvent = logSecurityEvent;
exports.logBusinessEvent = logBusinessEvent;
exports.logError = logError;
const winston_1 = __importDefault(require("winston"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const logsDir = path_1.default.join(__dirname, '../../logs');
if (!fs_1.default.existsSync(logsDir)) {
    fs_1.default.mkdirSync(logsDir, { recursive: true });
}
const logLevels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4
};
const logColors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'blue'
};
winston_1.default.addColors(logColors);
const logFormat = winston_1.default.format.combine(winston_1.default.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), winston_1.default.format.errors({ stack: true }), winston_1.default.format.json(), winston_1.default.format.printf(({ timestamp, level, message, stack, ...meta }) => {
    let log = `${timestamp} [${level.toUpperCase()}]: ${message}`;
    if (stack) {
        log += `\n${stack}`;
    }
    if (Object.keys(meta).length > 0) {
        log += `\n${JSON.stringify(meta, null, 2)}`;
    }
    return log;
}));
const consoleFormat = winston_1.default.format.combine(winston_1.default.format.colorize({ all: true }), winston_1.default.format.timestamp({ format: 'HH:mm:ss' }), winston_1.default.format.printf(({ timestamp, level, message, stack }) => {
    let log = `${timestamp} ${level}: ${message}`;
    if (stack) {
        log += `\n${stack}`;
    }
    return log;
}));
const transports = [];
if (process.env.NODE_ENV !== 'production') {
    transports.push(new winston_1.default.transports.Console({
        format: consoleFormat,
        level: process.env.LOG_LEVEL || 'debug'
    }));
}
transports.push(new winston_1.default.transports.File({
    filename: path_1.default.join(logsDir, 'app.log'),
    format: logFormat,
    level: process.env.LOG_LEVEL || 'info',
    maxsize: 10 * 1024 * 1024,
    maxFiles: 5,
    tailable: true
}));
transports.push(new winston_1.default.transports.File({
    filename: path_1.default.join(logsDir, 'error.log'),
    format: logFormat,
    level: 'error',
    maxsize: 10 * 1024 * 1024,
    maxFiles: 5,
    tailable: true
}));
if (process.env.NODE_ENV === 'production') {
    transports.push(new winston_1.default.transports.File({
        filename: path_1.default.join(logsDir, 'http.log'),
        format: logFormat,
        level: 'http',
        maxsize: 10 * 1024 * 1024,
        maxFiles: 3,
        tailable: true
    }));
}
exports.logger = winston_1.default.createLogger({
    levels: logLevels,
    format: logFormat,
    transports,
    exitOnError: false
});
function createRequestLogger(requestId) {
    return {
        error: (message, meta) => exports.logger.error(message, { requestId, ...meta }),
        warn: (message, meta) => exports.logger.warn(message, { requestId, ...meta }),
        info: (message, meta) => exports.logger.info(message, { requestId, ...meta }),
        http: (message, meta) => exports.logger.http(message, { requestId, ...meta }),
        debug: (message, meta) => exports.logger.debug(message, { requestId, ...meta })
    };
}
function logPerformance(operation, startTime, meta) {
    const duration = Date.now() - startTime;
    exports.logger.info(`Performance: ${operation} completed in ${duration}ms`, {
        operation,
        duration,
        ...meta
    });
}
function logDatabaseQuery(query, duration, rowCount) {
    exports.logger.debug('Database Query', {
        query: query.replace(/\s+/g, ' ').trim(),
        duration,
        rowCount
    });
}
function logSecurityEvent(event, details, severity = 'medium') {
    exports.logger.warn(`Security Event: ${event}`, {
        event,
        severity,
        timestamp: new Date().toISOString(),
        ...details
    });
}
function logBusinessEvent(event, details) {
    exports.logger.info(`Business Event: ${event}`, {
        event,
        timestamp: new Date().toISOString(),
        ...details
    });
}
function logError(error, context, meta) {
    exports.logger.error(`${context ? `[${context}] ` : ''}${error.message}`, {
        error: {
            name: error.name,
            message: error.message,
            stack: error.stack
        },
        context,
        ...meta
    });
}
exports.default = exports.logger;
//# sourceMappingURL=logger.js.map