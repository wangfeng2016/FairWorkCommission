import { PDFParsingResult } from '../types';
export interface EnhancedParsingSession {
    id: number;
    documentId: number;
    sessionToken: string;
    status: 'pending' | 'confirmed' | 'cancelled';
    parsingMetadata: {
        totalPages: number;
        overallConfidence: number;
        processingTime: number;
        tablesFound: number;
        classificationTables: number;
        payComponentTables: number;
        itemCounts: {
            award: number;
            classifications: number;
            payComponents: number;
            leaveEntitlements: number;
            tables: number;
        };
    };
    expiresAt: Date;
    createdAt: Date;
    updatedAt: Date;
}
export interface EnhancedPendingItem {
    id: number;
    sessionId: number;
    confidenceScore: number;
    sourceContext: string;
    sourceLocation: {
        pageNumber: number;
        extractedFromPage?: number;
    };
    status: 'pending' | 'confirmed' | 'rejected' | 'edited';
    userEdited: boolean;
    rawText?: string;
    createdAt: string;
    updatedAt: string;
}
export interface PendingEnhancedAward extends EnhancedPendingItem {
    extractedAwardId: string;
    extractedAwardName: string;
    extractedIndustry: string;
    extractedEffectiveDate: string;
    extractedPublishedDate: string;
    finalAwardId?: string;
    finalAwardName?: string;
    finalIndustry?: string;
    finalEffectiveDate?: string;
    finalPublishedDate?: string;
    classificationsCount: number;
    payComponentsCount: number;
    leaveEntitlementsCount: number;
}
export interface PendingEnhancedClassification extends EnhancedPendingItem {
    extractedId: string;
    extractedCategory: string;
    extractedGrade: number;
    extractedLevel: number;
    extractedTitle: string;
    extractedWeeklyRate: number;
    extractedHourlyRate: number;
    finalId?: string;
    finalCategory?: string;
    finalGrade?: number;
    finalLevel?: number;
    finalTitle?: string;
    finalWeeklyRate?: number;
    finalHourlyRate?: number;
    payComponentsCount: number;
}
export interface PendingEnhancedPayComponent extends EnhancedPendingItem {
    extractedId: string;
    extractedType: 'penalty_rate' | 'allowance' | 'base_rate';
    extractedName: string;
    extractedCalculationMethod: string;
    extractedCalculationValue: number;
    extractedBaseRate?: string;
    extractedConditions: string;
    extractedApplicableClassifications: string;
    finalId?: string;
    finalType?: 'penalty_rate' | 'allowance' | 'base_rate';
    finalName?: string;
    finalCalculationMethod?: string;
    finalCalculationValue?: number;
    finalBaseRate?: string;
    finalConditions?: string;
    finalApplicableClassifications?: string;
}
export interface PendingEnhancedLeaveEntitlement extends EnhancedPendingItem {
    extractedType: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
    extractedEntitlementHours: number;
    extractedAccrualRate: number;
    extractedConditions: string;
    extractedApplicableClassifications: string;
    finalType?: 'annual_leave' | 'sick_leave' | 'long_service_leave' | 'parental_leave';
    finalEntitlementHours?: number;
    finalAccrualRate?: number;
    finalConditions?: string;
    finalApplicableClassifications?: string;
}
export interface PendingEnhancedTable extends EnhancedPendingItem {
    extractedId: string;
    extractedType: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other';
    extractedTitle: string;
    extractedPageNumber: number;
    extractedRowCount: number;
    extractedColumnCount: number;
    extractedHeaders: string;
    extractedData: string;
    extractedMetadata: string;
    finalType?: 'classification_rates' | 'penalty_rates' | 'allowances' | 'leave_entitlements' | 'other';
    finalTitle?: string;
    finalHeaders?: string;
    finalData?: string;
}
export interface EnhancedBatchOperation {
    action: 'confirm' | 'reject' | 'delete';
    itemType: 'award' | 'classification' | 'payComponent' | 'leaveEntitlement' | 'table';
    itemIds: number[];
    filters?: {
        minConfidence?: number;
        maxConfidence?: number;
        status?: string;
        type?: string;
    };
}
export declare class EnhancedParsingPreviewService {
    createSessionFromDocument(documentId: number): Promise<string>;
    private generateEnhancedParsingResult;
    createParsingSession(parsingResult: PDFParsingResult): Promise<string>;
    private savePendingAward;
    private savePendingClassification;
    private savePendingPayComponent;
    private savePendingLeaveEntitlement;
    private savePendingTable;
    getParsingSession(sessionToken: string): Promise<{
        session: EnhancedParsingSession;
        award: PendingEnhancedAward;
        classifications: PendingEnhancedClassification[];
        payComponents: PendingEnhancedPayComponent[];
        leaveEntitlements: PendingEnhancedLeaveEntitlement[];
        tables: PendingEnhancedTable[];
    }>;
    updatePendingItem(sessionToken: string, itemType: 'award' | 'classification' | 'payComponent' | 'leaveEntitlement' | 'table', itemId: number, updates: any): Promise<void>;
    batchOperation(sessionToken: string, operation: EnhancedBatchOperation): Promise<void>;
    confirmParsingSession(sessionToken: string): Promise<{
        confirmedAward: number;
        confirmedClassifications: number;
        confirmedPayComponents: number;
        confirmedLeaveEntitlements: number;
        confirmedTables: number;
    }>;
    private confirmAward;
    private confirmClassification;
    private confirmPayComponent;
    private confirmLeaveEntitlement;
    private confirmTable;
    private validateSession;
    private logUserAction;
    private camelToSnake;
    private mapToEnhancedParsingSession;
    private mapToPendingEnhancedAward;
    private mapToPendingEnhancedClassification;
    private mapToPendingEnhancedPayComponent;
    private mapToPendingEnhancedLeaveEntitlement;
    private mapToPendingEnhancedTable;
}
export declare const enhancedParsingPreviewService: EnhancedParsingPreviewService;
//# sourceMappingURL=enhancedParsingPreviewService.d.ts.map