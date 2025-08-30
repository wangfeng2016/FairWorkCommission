export declare function validateEnvironment(): void;
export declare function getConfig(): {
    server: {
        port: number;
        nodeEnv: string;
        apiPrefix: string;
    };
    database: {
        host: string;
        port: number;
        name: string;
        user: string;
        password: string;
        ssl: boolean;
    };
    jwt: {
        secret: string;
        expiresIn: string;
    };
    upload: {
        dir: string;
        maxFileSize: number;
        allowedTypes: string[];
    };
    pdf: {
        timeout: number;
        maxConcurrent: number;
    };
    logging: {
        level: string;
    };
    rateLimit: {
        windowMs: number;
        maxRequests: number;
    };
    cors: {
        origin: string;
    };
    security: {
        bcryptRounds: number;
        sessionSecret: string | undefined;
    };
    monitoring: {
        healthCheckInterval: number;
        metricsEnabled: boolean;
    };
};
export declare function validateRequestData<T>(data: any, schema: any): T;
export declare function validateFileUpload(file: any): void;
declare const _default: {
    validateEnvironment: typeof validateEnvironment;
    getConfig: typeof getConfig;
    validateRequestData: typeof validateRequestData;
    validateFileUpload: typeof validateFileUpload;
};
export default _default;
//# sourceMappingURL=validation.d.ts.map