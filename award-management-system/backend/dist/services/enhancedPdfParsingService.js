"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.enhancedPdfParsingService = exports.EnhancedPDFParsingService = void 0;
const fs_1 = __importDefault(require("fs"));
const pdf_parse_1 = __importDefault(require("pdf-parse"));
const database_1 = require("../utils/database");
const logger_1 = require("../utils/logger");
const enhancedParsingPreviewService_1 = require("./enhancedParsingPreviewService");
const errorHandlers_1 = require("../utils/errorHandlers");
const enhancedParsingPatterns_1 = require("./enhancedParsingPatterns");
class EnhancedPDFParsingService {
    async parsePDFDocument(filePath, documentId) {
        try {
            logger_1.logger.info(`Starting enhanced PDF parsing for document ${documentId}`, { filePath });
            if (!fs_1.default.existsSync(filePath)) {
                throw new errorHandlers_1.PDFParsingError('PDF file not found');
            }
            const startTime = Date.now();
            const dataBuffer = fs_1.default.readFileSync(filePath);
            const pdfData = await (0, pdf_parse_1.default)(dataBuffer);
            if (!pdfData.text || pdfData.text.trim().length === 0) {
                throw new errorHandlers_1.PDFParsingError('PDF contains no readable text');
            }
            logger_1.logger.info(`PDF parsed successfully: ${pdfData.numpages} pages, ${pdfData.text.length} characters`);
            const tables = enhancedParsingPatterns_1.TableParser.identifyTables(pdfData.text);
            logger_1.logger.info(`Identified ${tables.length} tables`);
            const award = await this.extractAwardInfo(pdfData.text, tables);
            const classifications = await this.extractClassifications(pdfData.text, tables);
            award.classifications = classifications;
            const globalPayComponents = await this.extractGlobalPayComponents(pdfData.text, tables);
            award.globalPayComponents = globalPayComponents;
            await this.extractClassificationSpecificPayComponents(pdfData.text, tables, classifications);
            const leaveEntitlements = await this.extractLeaveEntitlements(pdfData.text, tables);
            award.leaveEntitlements = leaveEntitlements;
            const confidenceScore = this.calculateOverallConfidence(award, tables);
            const processingTime = Date.now() - startTime;
            const result = {
                award,
                tables,
                confidence_score: confidenceScore,
                parsing_metadata: {
                    total_pages: pdfData.numpages,
                    processed_pages: pdfData.numpages,
                    parsing_duration_ms: processingTime,
                    extraction_patterns_used: this.getUsedPatterns(),
                    tables_found: tables.length,
                    classification_tables: tables.filter(t => t.type === 'classification_rates').length,
                    pay_component_tables: tables.filter(t => t.type === 'penalty_rates' || t.type === 'allowances').length
                },
                errors: [],
                warnings: []
            };
            logger_1.logger.info(`Enhanced PDF parsing completed in ${processingTime}ms with confidence ${confidenceScore}`);
            return result;
        }
        catch (error) {
            logger_1.logger.error('Enhanced PDF parsing failed', { error: error.message, documentId });
            throw error;
        }
    }
    async extractAwardInfo(text, tables) {
        const patterns = enhancedParsingPatterns_1.ENHANCED_PARSING_PATTERNS.award;
        const idMatch = patterns.officialId.exec(text);
        const awardId = idMatch ? idMatch[1] : 'UNKNOWN';
        const titleMatch = patterns.title.exec(text);
        const awardName = titleMatch ? titleMatch[1].trim() : 'Unknown Award';
        const industry = this.determineIndustry(text);
        const effectiveDateMatch = patterns.effectiveDate.exec(text);
        const effectiveDate = effectiveDateMatch ? this.parseDate(effectiveDateMatch[1]) : new Date().toISOString().split('T')[0];
        const publishedDateMatch = patterns.publishedDate.exec(text);
        const publishedDate = publishedDateMatch ? this.parseDate(publishedDateMatch[1]) : effectiveDate;
        const award = {
            awardId: `MA${awardId.padStart(6, '0')}`,
            awardName,
            industry,
            effectiveDate,
            publishedDate,
            classifications: [],
            globalPayComponents: [],
            leaveEntitlements: [],
            confidence_score: this.calculateAwardConfidence(text),
            extracted_from_page: 1,
            raw_text: text.substring(0, 1000)
        };
        return award;
    }
    async extractClassifications(text, tables) {
        const classifications = [];
        const classificationTables = tables.filter(table => table.type === 'classification_rates');
        for (const table of classificationTables) {
            const tableClassifications = this.parseClassificationTable(table);
            classifications.push(...tableClassifications);
        }
        if (classifications.length === 0) {
            const textClassifications = this.extractClassificationsFromText(text);
            classifications.push(...textClassifications);
        }
        return classifications;
    }
    parseClassificationTable(table) {
        const classifications = [];
        const dataRows = table.rows.filter(row => row.rowType !== 'header');
        for (const row of dataRows) {
            const classification = this.parseClassificationRow(row, table.pageNumber);
            if (classification) {
                classifications.push(classification);
            }
        }
        return classifications;
    }
    parseClassificationRow(row, pageNumber) {
        const cells = row.cells;
        if (cells.length < 3) {
            return null;
        }
        let category = 'unknown';
        let grade = 1;
        let level = 1;
        let title = cells[0].value;
        let weeklyRate = 0;
        let hourlyRate = 0;
        const titleLower = title.toLowerCase();
        if (titleLower.includes('health worker')) {
            category = 'health_worker';
        }
        else if (titleLower.includes('administrative')) {
            category = 'administrative';
        }
        const gradeMatch = /grade\s+(\d+)/i.exec(title);
        if (gradeMatch) {
            grade = parseInt(gradeMatch[1]);
        }
        const levelMatch = /level\s+(\d+)/i.exec(title);
        if (levelMatch) {
            level = parseInt(levelMatch[1]);
        }
        for (const cell of cells) {
            if (cell.type === 'currency' && cell.parsedValue) {
                if (weeklyRate === 0) {
                    weeklyRate = cell.parsedValue;
                }
                else if (hourlyRate === 0) {
                    hourlyRate = cell.parsedValue;
                }
            }
        }
        if (weeklyRate > 0 && hourlyRate === 0) {
            if (weeklyRate < 100) {
                hourlyRate = weeklyRate;
                weeklyRate = hourlyRate * 38;
            }
            else {
                hourlyRate = weeklyRate / 38;
            }
        }
        const classification = {
            id: `${category}_grade${grade}_level${level}`,
            category,
            grade,
            level,
            title,
            weeklyRate,
            hourlyRate,
            payComponents: [],
            confidence_score: this.calculateClassificationConfidence(cells),
            extracted_from_page: pageNumber,
            raw_text: cells.map(c => c.value).join(' | ')
        };
        return classification;
    }
    extractClassificationsFromText(text) {
        const classifications = [];
        const patterns = enhancedParsingPatterns_1.ENHANCED_PARSING_PATTERNS.classifications.healthWorker;
        return classifications;
    }
    async extractGlobalPayComponents(text, tables) {
        const payComponents = [];
        const penaltyTables = tables.filter(table => table.type === 'penalty_rates');
        for (const table of penaltyTables) {
            const penaltyComponents = this.parsePenaltyRateTable(table);
            payComponents.push(...penaltyComponents);
        }
        const allowanceTables = tables.filter(table => table.type === 'allowances');
        for (const table of allowanceTables) {
            const allowanceComponents = this.parseAllowanceTable(table);
            payComponents.push(...allowanceComponents);
        }
        return payComponents;
    }
    parsePenaltyRateTable(table) {
        const components = [];
        const dataRows = table.rows.filter(row => row.rowType !== 'header');
        for (const row of dataRows) {
            const component = this.parsePenaltyRateRow(row, table.pageNumber);
            if (component) {
                components.push(component);
            }
        }
        return components;
    }
    parsePenaltyRateRow(row, pageNumber) {
        const cells = row.cells;
        if (cells.length < 2) {
            return null;
        }
        const conditionText = cells[0].value.toLowerCase();
        let conditionType = 'general';
        let multiplier = 1.0;
        if (conditionText.includes('evening')) {
            conditionType = 'evening';
        }
        else if (conditionText.includes('night')) {
            conditionType = 'night';
        }
        else if (conditionText.includes('saturday')) {
            conditionType = 'saturday';
        }
        else if (conditionText.includes('sunday')) {
            conditionType = 'sunday';
        }
        else if (conditionText.includes('overtime')) {
            conditionType = 'overtime';
        }
        for (const cell of cells) {
            if (cell.type === 'percentage' && cell.parsedValue) {
                multiplier = 1 + (cell.parsedValue / 100);
                break;
            }
            else if (cell.type === 'number' && cell.parsedValue && cell.parsedValue > 1) {
                multiplier = cell.parsedValue;
                break;
            }
        }
        const conditions = enhancedParsingPatterns_1.ConditionParser.parseWorkConditions(cells.map(c => c.value).join(' '));
        const component = {
            id: `penalty_${conditionType}_${Date.now()}`,
            type: 'penalty_rate',
            name: `${conditionType.charAt(0).toUpperCase() + conditionType.slice(1)} Penalty`,
            conditions,
            calculation: {
                method: 'multiplier',
                value: multiplier,
                baseRate: 'hourly'
            },
            applicableClassifications: [],
            confidence_score: this.calculatePayComponentConfidence(cells),
            extracted_from_page: pageNumber,
            raw_text: cells.map(c => c.value).join(' | ')
        };
        return component;
    }
    parseAllowanceTable(table) {
        const components = [];
        const dataRows = table.rows.filter(row => row.rowType !== 'header');
        for (const row of dataRows) {
            const component = this.parseAllowanceRow(row, table.pageNumber);
            if (component) {
                components.push(component);
            }
        }
        return components;
    }
    parseAllowanceRow(row, pageNumber) {
        const cells = row.cells;
        if (cells.length < 2) {
            return null;
        }
        const allowanceName = cells[0].value;
        let amount = 0;
        for (const cell of cells) {
            if (cell.type === 'currency' && cell.parsedValue) {
                amount = cell.parsedValue;
                break;
            }
        }
        if (amount === 0) {
            return null;
        }
        const component = {
            id: `allowance_${allowanceName.replace(/\s+/g, '_').toLowerCase()}_${Date.now()}`,
            type: 'allowance',
            name: allowanceName,
            conditions: [],
            calculation: {
                method: 'fixed_amount',
                value: amount
            },
            applicableClassifications: [],
            confidence_score: this.calculatePayComponentConfidence(cells),
            extracted_from_page: pageNumber,
            raw_text: cells.map(c => c.value).join(' | ')
        };
        return component;
    }
    async extractClassificationSpecificPayComponents(text, tables, classifications) {
        for (const classification of classifications) {
            const baseRateComponent = {
                id: `base_rate_${classification.id}`,
                type: 'base_rate',
                name: 'Base Rate',
                conditions: [],
                calculation: {
                    method: 'fixed_amount',
                    value: classification.hourlyRate,
                    baseRate: 'hourly'
                },
                applicableClassifications: [classification.id],
                confidence_score: classification.confidence_score,
                extracted_from_page: classification.extracted_from_page,
                raw_text: `Base rate for ${classification.title}`
            };
            classification.payComponents.push(baseRateComponent);
        }
    }
    async extractLeaveEntitlements(text, tables) {
        const leaveEntitlements = [];
        const leaveTables = tables.filter(table => table.type === 'leave_entitlements');
        for (const table of leaveTables) {
            const tableLeaveEntitlements = this.parseLeaveTable(table);
            leaveEntitlements.push(...tableLeaveEntitlements);
        }
        if (leaveEntitlements.length === 0) {
            const textLeaveEntitlements = this.extractLeaveFromText(text);
            leaveEntitlements.push(...textLeaveEntitlements);
        }
        return leaveEntitlements;
    }
    parseLeaveTable(table) {
        const entitlements = [];
        const dataRows = table.rows.filter(row => row.rowType !== 'header');
        for (const row of dataRows) {
            const entitlement = this.parseLeaveRow(row);
            if (entitlement) {
                entitlements.push(entitlement);
            }
        }
        return entitlements;
    }
    parseLeaveRow(row) {
        const cells = row.cells;
        if (cells.length < 2) {
            return null;
        }
        const leaveTypeText = cells[0].value.toLowerCase();
        let leaveType = 'annual_leave';
        if (leaveTypeText.includes('sick') || leaveTypeText.includes('personal')) {
            leaveType = 'sick_leave';
        }
        else if (leaveTypeText.includes('long service')) {
            leaveType = 'long_service_leave';
        }
        else if (leaveTypeText.includes('parental')) {
            leaveType = 'parental_leave';
        }
        let entitlementHours = 0;
        let accrualRate = 0;
        for (const cell of cells) {
            if (cell.type === 'number' && cell.parsedValue) {
                if (entitlementHours === 0) {
                    entitlementHours = cell.parsedValue;
                }
                else if (accrualRate === 0) {
                    accrualRate = cell.parsedValue;
                }
            }
        }
        const entitlement = {
            type: leaveType,
            entitlementHours,
            accrualRate,
            conditions: cells.map(c => c.value).join(' '),
            applicableClassifications: [],
            confidence_score: 0.8
        };
        return entitlement;
    }
    extractLeaveFromText(text) {
        const entitlements = [];
        const patterns = enhancedParsingPatterns_1.ENHANCED_PARSING_PATTERNS.leaveEntitlements;
        const annualLeaveMatch = patterns.annualLeave.entitlement.exec(text);
        if (annualLeaveMatch) {
            entitlements.push({
                type: 'annual_leave',
                entitlementHours: parseInt(annualLeaveMatch[1]) * 38,
                accrualRate: 2.92,
                applicableClassifications: [],
                confidence_score: 0.7
            });
        }
        return entitlements;
    }
    determineIndustry(text) {
        const lowerText = text.toLowerCase();
        const patterns = enhancedParsingPatterns_1.ENHANCED_PARSING_PATTERNS.award.industry;
        for (const [industry, pattern] of Object.entries(patterns)) {
            if (pattern.test(text)) {
                return industry.charAt(0).toUpperCase() + industry.slice(1);
            }
        }
        return 'General';
    }
    parseDate(dateStr) {
        try {
            const date = new Date(dateStr);
            return date.toISOString().split('T')[0];
        }
        catch {
            return new Date().toISOString().split('T')[0];
        }
    }
    calculateAwardConfidence(text) {
        let confidence = 0.5;
        if (/modern\s+award/gi.test(text))
            confidence += 0.2;
        if (/MA\d{6}/gi.test(text))
            confidence += 0.2;
        if (/fair\s+work/gi.test(text))
            confidence += 0.1;
        return Math.min(confidence, 1.0);
    }
    calculateClassificationConfidence(cells) {
        let confidence = 0.5;
        const hasCurrency = cells.some(cell => cell.type === 'currency');
        if (hasCurrency)
            confidence += 0.3;
        const hasLevel = cells.some(cell => /(?:level|grade)\s+\d+/i.test(cell.value));
        if (hasLevel)
            confidence += 0.2;
        return Math.min(confidence, 1.0);
    }
    calculatePayComponentConfidence(cells) {
        let confidence = 0.6;
        const hasNumber = cells.some(cell => cell.type === 'number' || cell.type === 'currency' || cell.type === 'percentage');
        if (hasNumber)
            confidence += 0.3;
        return Math.min(confidence, 1.0);
    }
    calculateOverallConfidence(award, tables) {
        let totalConfidence = award.confidence_score;
        let count = 1;
        for (const classification of award.classifications) {
            totalConfidence += classification.confidence_score;
            count++;
        }
        for (const table of tables) {
            totalConfidence += table.confidence;
            count++;
        }
        return totalConfidence / count;
    }
    getUsedPatterns() {
        return [
            'enhanced_award_patterns',
            'table_identification',
            'classification_extraction',
            'pay_component_extraction',
            'condition_parsing',
            'leave_entitlement_extraction'
        ];
    }
    async saveParsingResults(result) {
        try {
            logger_1.logger.info('Saving enhanced parsing results to database');
            const sessionToken = await enhancedParsingPreviewService_1.enhancedParsingPreviewService.createParsingSession({
                award: result.award,
                tables: result.tables,
                confidence_score: result.confidence_score,
                metadata: result.parsing_metadata
            });
            await (0, logger_1.logBusinessEvent)('pdf_parsing_completed', {
                sessionToken,
                confidence: result.confidence_score,
                tablesFound: result.tables.length,
                classificationsFound: result.award.classifications.length,
                payComponentsFound: result.award.globalPayComponents.length
            });
            logger_1.logger.info('Enhanced parsing results saved successfully', { sessionToken });
            return sessionToken;
        }
        catch (error) {
            logger_1.logger.error('Failed to save enhanced parsing results', { error: error.message });
            throw error;
        }
    }
    async handleParsingFailure(documentId, error) {
        try {
            await (0, database_1.db)('document_parsing_log')
                .where('id', documentId)
                .update({
                status: 'failed',
                error_message: error.message,
                parsed_at: new Date()
            });
            await (0, logger_1.logBusinessEvent)('pdf_parsing_failed', {
                documentId,
                error: error.message
            });
        }
        catch (dbError) {
            logger_1.logger.error('Failed to update parsing failure status', { dbError: dbError.message });
        }
    }
}
exports.EnhancedPDFParsingService = EnhancedPDFParsingService;
exports.enhancedPdfParsingService = new EnhancedPDFParsingService();
//# sourceMappingURL=enhancedPdfParsingService.js.map