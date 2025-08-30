import { Knex } from 'knex';
export declare const db: Knex;
export declare function connectDatabase(): Promise<void>;
export declare function disconnectDatabase(): Promise<void>;
export declare function runMigrations(): Promise<void>;
export declare function rollbackMigrations(): Promise<void>;
export declare function runSeeds(): Promise<void>;
export declare function checkDatabaseHealth(): Promise<{
    status: 'healthy' | 'unhealthy';
    latency: number;
    error?: string;
}>;
export declare function withTransaction<T>(callback: (trx: Knex.Transaction) => Promise<T>): Promise<T>;
export declare function getDatabaseStats(): Promise<{
    totalConnections: number;
    activeConnections: number;
    idleConnections: number;
    version: string;
}>;
export default db;
//# sourceMappingURL=database.d.ts.map