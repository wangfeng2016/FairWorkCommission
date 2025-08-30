export interface MigrationResult {
    migratedAwards: number;
    migratedClassifications: number;
    migratedPayComponents: number;
    migratedLeaveEntitlements: number;
    errors: string[];
    warnings: string[];
}
export interface MigrationOptions {
    dryRun?: boolean;
    batchSize?: number;
    skipExisting?: boolean;
    validateData?: boolean;
}
export declare class DataMigrationTool {
    migrateAllData(options?: MigrationOptions): Promise<MigrationResult>;
    private migrateAwards;
    private migrateClassifications;
    private createDefaultLeaveEntitlements;
    private transformAwardData;
    private transformClassificationData;
    private createDefaultLeaveEntitlementsForAward;
    private determinePayComponentType;
    private extractCalculationMethod;
    private extractCalculationValue;
    private extractBaseRate;
    private extractConditions;
    private validateAwardData;
    private validateClassificationData;
    private validatePayComponentData;
    getMigrationStatus(): Promise<{
        totalAwards: number;
        migratedAwards: number;
        totalClassifications: number;
        migratedClassifications: number;
        totalPayComponents: number;
        totalLeaveEntitlements: number;
    }>;
}
export declare const dataMigrationTool: DataMigrationTool;
//# sourceMappingURL=dataMigrationTool.d.ts.map