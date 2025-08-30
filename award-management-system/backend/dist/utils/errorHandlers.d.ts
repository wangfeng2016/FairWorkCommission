import { Request, Response, NextFunction } from 'express';
export declare class AppError extends Error {
    readonly statusCode: number;
    readonly isOperational: boolean;
    readonly code?: string;
    constructor(message: string, statusCode?: number, isOperational?: boolean, code?: string);
}
export declare class ValidationError extends AppError {
    constructor(message: string, field?: string);
}
export declare class NotFoundError extends AppError {
    constructor(resource?: string);
}
export declare class UnauthorizedError extends AppError {
    constructor(message?: string);
}
export declare class ForbiddenError extends AppError {
    constructor(message?: string);
}
export declare class ConflictError extends AppError {
    constructor(message?: string);
}
export declare class DatabaseError extends AppError {
    constructor(message?: string);
}
export declare class PDFParsingError extends AppError {
    constructor(message?: string);
}
export declare class FileUploadError extends AppError {
    constructor(message?: string);
}
export declare function errorHandler(error: Error | AppError, req: Request, res: Response, next: NextFunction): void;
export declare function notFoundHandler(req: Request, res: Response, next: NextFunction): void;
export declare function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>): (req: Request, res: Response, next: NextFunction) => void;
export declare function createValidationError(field: string, message: string): ValidationError;
export declare function handleDatabaseError(error: any): DatabaseError;
export declare function successResponse(res: Response, data: any, message?: string, statusCode?: number): void;
export declare function paginatedResponse(res: Response, data: any[], total: number, page: number, limit: number, message?: string): void;
declare const _default: {
    AppError: typeof AppError;
    ValidationError: typeof ValidationError;
    NotFoundError: typeof NotFoundError;
    UnauthorizedError: typeof UnauthorizedError;
    ForbiddenError: typeof ForbiddenError;
    ConflictError: typeof ConflictError;
    DatabaseError: typeof DatabaseError;
    PDFParsingError: typeof PDFParsingError;
    FileUploadError: typeof FileUploadError;
    errorHandler: typeof errorHandler;
    notFoundHandler: typeof notFoundHandler;
    asyncHandler: typeof asyncHandler;
    createValidationError: typeof createValidationError;
    handleDatabaseError: typeof handleDatabaseError;
    successResponse: typeof successResponse;
    paginatedResponse: typeof paginatedResponse;
};
export default _default;
//# sourceMappingURL=errorHandlers.d.ts.map