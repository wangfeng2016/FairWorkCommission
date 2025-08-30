"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FileUploadError = exports.PDFParsingError = exports.DatabaseError = exports.ConflictError = exports.ForbiddenError = exports.UnauthorizedError = exports.NotFoundError = exports.ValidationError = exports.AppError = void 0;
exports.errorHandler = errorHandler;
exports.notFoundHandler = notFoundHandler;
exports.asyncHandler = asyncHandler;
exports.createValidationError = createValidationError;
exports.handleDatabaseError = handleDatabaseError;
exports.successResponse = successResponse;
exports.paginatedResponse = paginatedResponse;
const logger_1 = require("./logger");
class AppError extends Error {
    constructor(message, statusCode = 500, isOperational = true, code) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.code = code;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
class ValidationError extends AppError {
    constructor(message, field) {
        super(message, 400, true, 'VALIDATION_ERROR');
        this.name = 'ValidationError';
    }
}
exports.ValidationError = ValidationError;
class NotFoundError extends AppError {
    constructor(resource = 'Resource') {
        super(`${resource} not found`, 404, true, 'NOT_FOUND');
        this.name = 'NotFoundError';
    }
}
exports.NotFoundError = NotFoundError;
class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized access') {
        super(message, 401, true, 'UNAUTHORIZED');
        this.name = 'UnauthorizedError';
    }
}
exports.UnauthorizedError = UnauthorizedError;
class ForbiddenError extends AppError {
    constructor(message = 'Forbidden access') {
        super(message, 403, true, 'FORBIDDEN');
        this.name = 'ForbiddenError';
    }
}
exports.ForbiddenError = ForbiddenError;
class ConflictError extends AppError {
    constructor(message = 'Resource conflict') {
        super(message, 409, true, 'CONFLICT');
        this.name = 'ConflictError';
    }
}
exports.ConflictError = ConflictError;
class DatabaseError extends AppError {
    constructor(message = 'Database operation failed') {
        super(message, 500, true, 'DATABASE_ERROR');
        this.name = 'DatabaseError';
    }
}
exports.DatabaseError = DatabaseError;
class PDFParsingError extends AppError {
    constructor(message = 'PDF parsing failed') {
        super(message, 422, true, 'PDF_PARSING_ERROR');
        this.name = 'PDFParsingError';
    }
}
exports.PDFParsingError = PDFParsingError;
class FileUploadError extends AppError {
    constructor(message = 'File upload failed') {
        super(message, 400, true, 'FILE_UPLOAD_ERROR');
        this.name = 'FileUploadError';
    }
}
exports.FileUploadError = FileUploadError;
function errorHandler(error, req, res, next) {
    let statusCode = 500;
    let message = 'Internal Server Error';
    let code = 'INTERNAL_ERROR';
    let isOperational = false;
    if (error instanceof AppError) {
        statusCode = error.statusCode;
        message = error.message;
        code = error.code || 'APP_ERROR';
        isOperational = error.isOperational;
    }
    else if (error.name === 'ValidationError') {
        statusCode = 400;
        message = error.message;
        code = 'VALIDATION_ERROR';
        isOperational = true;
    }
    else if (error.name === 'CastError') {
        statusCode = 400;
        message = 'Invalid data format';
        code = 'CAST_ERROR';
        isOperational = true;
    }
    else if (error.name === 'JsonWebTokenError') {
        statusCode = 401;
        message = 'Invalid token';
        code = 'INVALID_TOKEN';
        isOperational = true;
    }
    else if (error.name === 'TokenExpiredError') {
        statusCode = 401;
        message = 'Token expired';
        code = 'TOKEN_EXPIRED';
        isOperational = true;
    }
    else if (error.name === 'MulterError') {
        statusCode = 400;
        message = handleMulterError(error);
        code = 'FILE_UPLOAD_ERROR';
        isOperational = true;
    }
    else if (error.code === '23505') {
        statusCode = 409;
        message = 'Resource already exists';
        code = 'DUPLICATE_RESOURCE';
        isOperational = true;
    }
    else if (error.code === '23503') {
        statusCode = 400;
        message = 'Referenced resource does not exist';
        code = 'FOREIGN_KEY_VIOLATION';
        isOperational = true;
    }
    else if (error.code === '23502') {
        statusCode = 400;
        message = 'Required field is missing';
        code = 'NOT_NULL_VIOLATION';
        isOperational = true;
    }
    if (!isOperational || statusCode >= 500) {
        (0, logger_1.logError)(error, 'ErrorHandler', {
            statusCode,
            code,
            path: req.path,
            method: req.method,
            ip: req.ip,
            userAgent: req.get('User-Agent')
        });
    }
    else {
        logger_1.logger.warn(`Operational error: ${message}`, {
            statusCode,
            code,
            path: req.path,
            method: req.method,
            ip: req.ip
        });
    }
    const errorResponse = {
        success: false,
        error: {
            message,
            code,
            statusCode,
            timestamp: new Date().toISOString(),
            path: req.path,
            method: req.method
        }
    };
    if (process.env.NODE_ENV === 'development') {
        errorResponse.error.stack = error.stack;
    }
    res.status(statusCode).json(errorResponse);
}
function handleMulterError(error) {
    switch (error.code) {
        case 'LIMIT_FILE_SIZE':
            return 'File size too large';
        case 'LIMIT_FILE_COUNT':
            return 'Too many files';
        case 'LIMIT_UNEXPECTED_FILE':
            return 'Unexpected file field';
        case 'LIMIT_PART_COUNT':
            return 'Too many parts';
        case 'LIMIT_FIELD_KEY':
            return 'Field name too long';
        case 'LIMIT_FIELD_VALUE':
            return 'Field value too long';
        case 'LIMIT_FIELD_COUNT':
            return 'Too many fields';
        default:
            return 'File upload error';
    }
}
function notFoundHandler(req, res, next) {
    const error = new NotFoundError(`Route ${req.method} ${req.path}`);
    next(error);
}
function asyncHandler(fn) {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
function createValidationError(field, message) {
    return new ValidationError(`${field}: ${message}`, field);
}
function handleDatabaseError(error) {
    let message = 'Database operation failed';
    if (error.code) {
        switch (error.code) {
            case '23505':
                message = 'Duplicate entry';
                break;
            case '23503':
                message = 'Referenced resource does not exist';
                break;
            case '23502':
                message = 'Required field is missing';
                break;
            case '42P01':
                message = 'Table does not exist';
                break;
            case '42703':
                message = 'Column does not exist';
                break;
            default:
                message = error.message || message;
        }
    }
    return new DatabaseError(message);
}
function successResponse(res, data, message = 'Success', statusCode = 200) {
    res.status(statusCode).json({
        success: true,
        message,
        data,
        timestamp: new Date().toISOString()
    });
}
function paginatedResponse(res, data, total, page, limit, message = 'Success') {
    const totalPages = Math.ceil(total / limit);
    res.status(200).json({
        success: true,
        message,
        data,
        pagination: {
            total,
            page,
            limit,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1
        },
        timestamp: new Date().toISOString()
    });
}
exports.default = {
    AppError,
    ValidationError,
    NotFoundError,
    UnauthorizedError,
    ForbiddenError,
    ConflictError,
    DatabaseError,
    PDFParsingError,
    FileUploadError,
    errorHandler,
    notFoundHandler,
    asyncHandler,
    createValidationError,
    handleDatabaseError,
    successResponse,
    paginatedResponse
};
//# sourceMappingURL=errorHandlers.js.map