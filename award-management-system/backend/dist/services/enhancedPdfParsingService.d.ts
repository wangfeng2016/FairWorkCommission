import { PDFParsingResult } from '../types';
export declare class EnhancedPDFParsingService {
    parsePDFDocument(filePath: string, documentId: number): Promise<PDFParsingResult>;
    private extractAwardInfo;
    private extractClassifications;
    private parseClassificationTable;
    private parseClassificationRow;
    private extractClassificationsFromText;
    private extractGlobalPayComponents;
    private parsePenaltyRateTable;
    private parsePenaltyRateRow;
    private parseAllowanceTable;
    private parseAllowanceRow;
    private extractClassificationSpecificPayComponents;
    private extractLeaveEntitlements;
    private parseLeaveTable;
    private parseLeaveRow;
    private extractLeaveFromText;
    private determineIndustry;
    private parseDate;
    private calculateAwardConfidence;
    private calculateClassificationConfidence;
    private calculatePayComponentConfidence;
    private calculateOverallConfidence;
    private getUsedPatterns;
    saveParsingResults(result: PDFParsingResult): Promise<string>;
    handleParsingFailure(documentId: number, error: Error): Promise<void>;
}
export declare const enhancedPdfParsingService: EnhancedPDFParsingService;
//# sourceMappingURL=enhancedPdfParsingService.d.ts.map