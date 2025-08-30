import { WorkConditionDef, ParsedTableData } from '../types';
export declare const ENHANCED_PARSING_PATTERNS: {
    award: {
        officialId: RegExp;
        title: RegExp;
        industry: {
            health: RegExp;
            administrative: RegExp;
            education: RegExp;
            hospitality: RegExp;
            construction: RegExp;
        };
        effectiveDate: RegExp;
        publishedDate: RegExp;
    };
    tables: {
        classificationTable: {
            headers: RegExp;
            titlePatterns: RegExp[];
        };
        penaltyAllowanceTable: {
            headers: RegExp;
            titlePatterns: RegExp[];
        };
        leaveTable: {
            headers: RegExp;
            titlePatterns: RegExp[];
        };
    };
    classifications: {
        healthWorker: {
            categories: {
                health_worker: RegExp;
                administrative: RegExp;
                support: RegExp;
            };
            grade: RegExp;
            level: RegExp;
            weeklyRate: RegExp;
            hourlyRate: RegExp;
        };
    };
    workConditions: {
        timeBased: {
            evening: RegExp;
            night: RegExp;
            weekend: RegExp;
        };
        dayBased: {
            saturday: RegExp;
            sunday: RegExp;
            publicHoliday: RegExp;
            weekday: RegExp;
        };
        durationBased: {
            overtime: RegExp;
            longService: RegExp;
        };
    };
    payComponents: {
        baseRate: {
            hourly: RegExp;
            weekly: RegExp;
        };
        penaltyRates: {
            evening: RegExp;
            night: RegExp;
            saturday: RegExp;
            sunday: RegExp;
            publicHoliday: RegExp;
            overtime: RegExp;
        };
        allowances: {
            meal: RegExp;
            transport: RegExp;
            uniform: RegExp;
            qualification: RegExp;
        };
    };
    leaveEntitlements: {
        annualLeave: {
            entitlement: RegExp;
            accrual: RegExp;
        };
        sickLeave: {
            entitlement: RegExp;
            accrual: RegExp;
        };
        longServiceLeave: {
            entitlement: RegExp;
            eligibility: RegExp;
        };
    };
};
export declare class TableParser {
    static identifyTables(text: string): ParsedTableData[];
    private static identifyTableType;
    private static parseTableRow;
    private static detectCellType;
    private static parseCellValue;
    private static looksLikeHeader;
    private static containsRates;
    private static containsConditions;
    private static looksLikeEndOfTable;
    private static estimatePageNumber;
}
export declare class ConditionParser {
    static parseWorkConditions(text: string): WorkConditionDef[];
    private static parseTimeBased;
    private static parseDayBased;
    private static parseDurationBased;
}
//# sourceMappingURL=enhancedParsingPatterns.d.ts.map