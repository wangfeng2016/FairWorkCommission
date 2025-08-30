import winston from 'winston';
export declare const logger: winston.Logger;
export declare function createRequestLogger(requestId: string): {
    error: (message: string, meta?: any) => winston.Logger;
    warn: (message: string, meta?: any) => winston.Logger;
    info: (message: string, meta?: any) => winston.Logger;
    http: (message: string, meta?: any) => winston.Logger;
    debug: (message: string, meta?: any) => winston.Logger;
};
export declare function logPerformance(operation: string, startTime: number, meta?: any): void;
export declare function logDatabaseQuery(query: string, duration: number, rowCount?: number): void;
export declare function logSecurityEvent(event: string, details: any, severity?: 'low' | 'medium' | 'high'): void;
export declare function logBusinessEvent(event: string, details: any): void;
export declare function logError(error: Error, context?: string, meta?: any): void;
export default logger;
//# sourceMappingURL=logger.d.ts.map