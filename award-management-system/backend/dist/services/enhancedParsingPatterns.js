"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConditionParser = exports.TableParser = exports.ENHANCED_PARSING_PATTERNS = void 0;
exports.ENHANCED_PARSING_PATTERNS = {
    award: {
        officialId: /(?:Modern\s+Award|MA)\s*(\d{6})/gi,
        title: /^([A-Z][^\n]*(?:Award|Agreement)\s*\d{4})$/gm,
        industry: {
            health: /(?:health|medical|hospital|nursing|allied\s+health)/gi,
            administrative: /(?:administrative|clerical|office|support)/gi,
            education: /(?:education|school|university|teaching)/gi,
            hospitality: /(?:hospitality|hotel|restaurant|catering)/gi,
            construction: /(?:construction|building|trades)/gi
        },
        effectiveDate: /(?:effective|commencing|from)\s*(?:date)?:?\s*(\d{1,2}[\s\/\-]\w+[\s\/\-]\d{4}|\d{4}[\s\/\-]\d{1,2}[\s\/\-]\d{1,2})/gi,
        publishedDate: /(?:published|made|gazetted)\s*(?:on)?:?\s*(\d{1,2}[\s\/\-]\w+[\s\/\-]\d{4})/gi
    },
    tables: {
        classificationTable: {
            headers: /(?:classification|level|grade|category).*?(?:weekly|hourly|rate|salary)/gi,
            titlePatterns: [
                /minimum\s+(?:weekly\s+)?rates?\s+of\s+pay/gi,
                /classification\s+(?:and\s+)?(?:weekly\s+)?rates?/gi,
                /pay\s+rates?\s+for\s+(?:health\s+)?workers?/gi,
                /salary\s+(?:and\s+)?classification\s+structure/gi
            ]
        },
        penaltyAllowanceTable: {
            headers: /(?:penalty|allowance|overtime|shift).*?(?:rate|amount|percentage)/gi,
            titlePatterns: [
                /penalty\s+rates?/gi,
                /shift\s+(?:and\s+)?penalty\s+rates?/gi,
                /allowances?/gi,
                /overtime\s+rates?/gi
            ]
        },
        leaveTable: {
            headers: /(?:leave|annual|sick|long\s+service).*?(?:entitlement|hours|weeks)/gi,
            titlePatterns: [
                /leave\s+entitlements?/gi,
                /annual\s+leave/gi,
                /sick\s+leave/gi,
                /long\s+service\s+leave/gi
            ]
        }
    },
    classifications: {
        healthWorker: {
            categories: {
                'health_worker': /health\s+worker/gi,
                'administrative': /administrative\s+(?:and\s+)?clerical/gi,
                'support': /support\s+services/gi
            },
            grade: /grade\s+(\d+)/gi,
            level: /level\s+(\d+)/gi,
            weeklyRate: /\$([0-9,]+(?:\.\d{2})?)\s*(?:per\s+week)?/gi,
            hourlyRate: /\$([0-9,]+(?:\.\d{2})?)\s*(?:per\s+hour)?/gi
        }
    },
    workConditions: {
        timeBased: {
            evening: /evening\s*(?:work|shift)?.*?(\d{1,2}:?\d{0,2}\s*(?:pm|PM))\s*(?:to|-)\s*(\d{1,2}:?\d{0,2}\s*(?:am|AM|pm|PM))/gi,
            night: /night\s*(?:work|shift)?.*?(\d{1,2}:?\d{0,2}\s*(?:pm|PM))\s*(?:to|-)\s*(\d{1,2}:?\d{0,2}\s*(?:am|AM))/gi,
            weekend: /(?:saturday|sunday|weekend)\s*(?:work|shift)?/gi
        },
        dayBased: {
            saturday: /saturday/gi,
            sunday: /sunday/gi,
            publicHoliday: /public\s+holiday/gi,
            weekday: /(?:monday|tuesday|wednesday|thursday|friday|weekday)/gi
        },
        durationBased: {
            overtime: /(?:more\s+than|over|exceeding)\s+(\d+)\s+hours?/gi,
            longService: /(?:more\s+than|over|exceeding)\s+(\d+)\s+(?:years?|weeks?)/gi
        }
    },
    payComponents: {
        baseRate: {
            hourly: /\$([0-9,]+\.\d{2})\s*(?:per\s+hour|hourly)/gi,
            weekly: /\$([0-9,]+\.\d{2})\s*(?:per\s+week|weekly)/gi
        },
        penaltyRates: {
            evening: /evening.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
            night: /night.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
            saturday: /saturday.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
            sunday: /sunday.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
            publicHoliday: /public\s+holiday.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi,
            overtime: /overtime.*?(\d+(?:\.\d+)?)\s*(?:%|percent|times?)/gi
        },
        allowances: {
            meal: /meal\s+allowance.*?\$([0-9,]+\.\d{2})/gi,
            transport: /transport\s+allowance.*?\$([0-9,]+\.\d{2})/gi,
            uniform: /uniform\s+allowance.*?\$([0-9,]+\.\d{2})/gi,
            qualification: /qualification\s+allowance.*?\$([0-9,]+\.\d{2})/gi
        }
    },
    leaveEntitlements: {
        annualLeave: {
            entitlement: /annual\s+leave.*?(\d+)\s*(?:weeks?|hours?)/gi,
            accrual: /accrues?\s+at.*?(\d+(?:\.\d+)?)\s*(?:hours?|days?)\s*per\s*(?:week|month)/gi
        },
        sickLeave: {
            entitlement: /(?:sick|personal)\s+leave.*?(\d+)\s*(?:weeks?|hours?|days?)/gi,
            accrual: /accrues?\s+at.*?(\d+(?:\.\d+)?)\s*(?:hours?|days?)\s*per\s*(?:week|month)/gi
        },
        longServiceLeave: {
            entitlement: /long\s+service\s+leave.*?(\d+)\s*(?:weeks?|months?)/gi,
            eligibility: /after\s+(\d+)\s*(?:years?|months?)\s*(?:of\s+)?(?:continuous\s+)?(?:service|employment)/gi
        }
    }
};
class TableParser {
    static identifyTables(text) {
        const tables = [];
        const lines = text.split('\n');
        let currentTable = null;
        let tableId = 1;
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            const tableType = this.identifyTableType(line);
            if (tableType) {
                if (currentTable && currentTable.rows.length > 0) {
                    tables.push(currentTable);
                }
                currentTable = {
                    id: `table_${tableId++}`,
                    type: tableType,
                    title: line,
                    headers: [],
                    rows: [],
                    pageNumber: this.estimatePageNumber(i, lines.length),
                    confidence: 0.8,
                    metadata: {
                        rowCount: 0,
                        columnCount: 0,
                        hasNestedHeaders: false,
                        containsRates: false,
                        containsConditions: false
                    }
                };
                continue;
            }
            if (currentTable) {
                const tableRow = this.parseTableRow(line);
                if (tableRow) {
                    if (currentTable.rows.length === 0 && this.looksLikeHeader(line)) {
                        currentTable.headers = tableRow.cells.map(cell => cell.value);
                        tableRow.rowType = 'header';
                    }
                    currentTable.rows.push(tableRow);
                    currentTable.metadata.rowCount = currentTable.rows.length;
                    currentTable.metadata.columnCount = Math.max(currentTable.metadata.columnCount, tableRow.cells.length);
                    if (this.containsRates(line)) {
                        currentTable.metadata.containsRates = true;
                    }
                    if (this.containsConditions(line)) {
                        currentTable.metadata.containsConditions = true;
                    }
                }
                else if (line === '' || this.looksLikeEndOfTable(line)) {
                    if (currentTable.rows.length > 0) {
                        tables.push(currentTable);
                    }
                    currentTable = null;
                }
            }
        }
        if (currentTable && currentTable.rows.length > 0) {
            tables.push(currentTable);
        }
        return tables;
    }
    static identifyTableType(line) {
        const lowerLine = line.toLowerCase();
        for (const pattern of exports.ENHANCED_PARSING_PATTERNS.tables.classificationTable.titlePatterns) {
            if (pattern.test(line)) {
                return 'classification_rates';
            }
        }
        for (const pattern of exports.ENHANCED_PARSING_PATTERNS.tables.penaltyAllowanceTable.titlePatterns) {
            if (pattern.test(line)) {
                if (lowerLine.includes('penalty'))
                    return 'penalty_rates';
                if (lowerLine.includes('allowance'))
                    return 'allowances';
            }
        }
        for (const pattern of exports.ENHANCED_PARSING_PATTERNS.tables.leaveTable.titlePatterns) {
            if (pattern.test(line)) {
                return 'leave_entitlements';
            }
        }
        return null;
    }
    static parseTableRow(line) {
        const cells = line.split(/\s{2,}|\t/).filter(cell => cell.trim());
        if (cells.length < 2) {
            return null;
        }
        const tableCells = cells.map(cellValue => {
            const trimmed = cellValue.trim();
            return {
                value: trimmed,
                type: this.detectCellType(trimmed),
                parsedValue: this.parseCellValue(trimmed)
            };
        });
        return {
            cells: tableCells,
            rowType: 'data'
        };
    }
    static detectCellType(value) {
        if (/^\$[0-9,]+\.\d{2}$/.test(value))
            return 'currency';
        if (/^\d+(?:\.\d+)?%$/.test(value))
            return 'percentage';
        if (/^\d+(?:\.\d+)?$/.test(value))
            return 'number';
        if (/^\d{1,2}[\/-]\d{1,2}[\/-]\d{4}$/.test(value))
            return 'date';
        return 'text';
    }
    static parseCellValue(value) {
        const type = this.detectCellType(value);
        switch (type) {
            case 'currency':
                return parseFloat(value.replace(/[$,]/g, ''));
            case 'percentage':
                return parseFloat(value.replace('%', ''));
            case 'number':
                return parseFloat(value);
            case 'date':
                return new Date(value);
            default:
                return undefined;
        }
    }
    static looksLikeHeader(line) {
        const lowerLine = line.toLowerCase();
        const headerKeywords = ['classification', 'level', 'grade', 'rate', 'weekly', 'hourly', 'amount', 'percentage'];
        return headerKeywords.some(keyword => lowerLine.includes(keyword));
    }
    static containsRates(line) {
        return /\$[0-9,]+\.\d{2}/.test(line) || /\d+(?:\.\d+)?%/.test(line);
    }
    static containsConditions(line) {
        const conditionKeywords = ['evening', 'night', 'weekend', 'overtime', 'holiday', 'shift'];
        const lowerLine = line.toLowerCase();
        return conditionKeywords.some(keyword => lowerLine.includes(keyword));
    }
    static looksLikeEndOfTable(line) {
        return /^\d+\.\s/.test(line);
    }
    static estimatePageNumber(lineIndex, totalLines) {
        return Math.floor(lineIndex / 50) + 1;
    }
}
exports.TableParser = TableParser;
class ConditionParser {
    static parseWorkConditions(text) {
        const conditions = [];
        this.parseTimeBased(text, conditions);
        this.parseDayBased(text, conditions);
        this.parseDurationBased(text, conditions);
        return conditions;
    }
    static parseTimeBased(text, conditions) {
        const patterns = exports.ENHANCED_PARSING_PATTERNS.workConditions.timeBased;
        let match;
        while ((match = patterns.evening.exec(text)) !== null) {
            conditions.push({
                type: 'time_based',
                name: 'Evening Shift',
                description: `Evening work from ${match[1]} to ${match[2]}`,
                timeRange: { start: match[1], end: match[2] },
                shiftType: 'evening'
            });
        }
        while ((match = patterns.night.exec(text)) !== null) {
            conditions.push({
                type: 'time_based',
                name: 'Night Shift',
                description: `Night work from ${match[1]} to ${match[2]}`,
                timeRange: { start: match[1], end: match[2] },
                shiftType: 'night'
            });
        }
    }
    static parseDayBased(text, conditions) {
        const patterns = exports.ENHANCED_PARSING_PATTERNS.workConditions.dayBased;
        Object.entries(patterns).forEach(([dayType, pattern]) => {
            if (pattern.test(text)) {
                conditions.push({
                    type: 'day_based',
                    name: `${dayType.charAt(0).toUpperCase() + dayType.slice(1)} Work`,
                    description: `Work performed on ${dayType}`,
                    dayType: dayType
                });
            }
        });
    }
    static parseDurationBased(text, conditions) {
        const patterns = exports.ENHANCED_PARSING_PATTERNS.workConditions.durationBased;
        let match;
        while ((match = patterns.overtime.exec(text)) !== null) {
            conditions.push({
                type: 'duration_based',
                name: 'Overtime Hours',
                description: `Work exceeding ${match[1]} hours`,
                durationCondition: {
                    operator: '>',
                    value: parseInt(match[1]),
                    unit: 'hours'
                }
            });
        }
    }
}
exports.ConditionParser = ConditionParser;
//# sourceMappingURL=enhancedParsingPatterns.js.map