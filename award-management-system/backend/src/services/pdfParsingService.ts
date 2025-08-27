// PDF Parsing Service
// 遵循Linux之父的设计哲学：专注于一件事并做好，模块化的PDF解析

import fs from 'fs';
import path from 'path';
import pdf from 'pdf-parse';
import { db } from '../utils/database';
import { logger, logBusinessEvent } from '../utils/logger';
import { parsingPreviewService } from './parsingPreviewService';
import { PDFParsingError } from '../utils/errorHandlers';
import { 
  PDFParsingResult, 
  ExtractedAward, 
  ExtractedRule, 
  ExtractedClassification,
  DocumentParsingLog 
} from '../types';

// PDF parsing patterns and rules
const PARSING_PATTERNS = {
  // Award identification patterns
  awardCode: /(?:Award|MA)\s*(\d{6})/gi,
  awardTitle: /^([A-Z][^\n]*(?:Award|Agreement)\s*\d{4})$/gm,
  
  // Classification patterns
  classificationLevel: /(?:Level|Grade|Class)\s*(\d+|[A-Z]+\d*)/gi,
  wageRate: /\$([0-9,]+\.\d{2})(?:\s*per\s*(hour|week|day))?/gi,
  
  // Rule patterns
  overtimeRate: /overtime.*?([0-9.]+)\s*times?|([0-9.]+)x/gi,
  penaltyRate: /penalty.*?([0-9.]+)\s*times?|([0-9.]+)%/gi,
  allowanceAmount: /allowance.*?\$([0-9,]+\.\d{2})/gi,
  
  // Date patterns
  effectiveDate: /effective\s*(?:from|date)?:?\s*(\d{1,2}[/-]\d{1,2}[/-]\d{4}|\d{4}[/-]\d{1,2}[/-]\d{1,2})/gi,
  
  // Section headers
  sectionHeader: /^\d+\.?\s+([A-Z][^\n]*)/gm,
  subSectionHeader: /^\d+\.\d+\.?\s+([A-Z][^\n]*)/gm
};

// Industry classification mapping
const INDUSTRY_MAPPING: { [key: string]: string } = {
  'building': 'Construction',
  'construction': 'Construction',
  'hospitality': 'Hospitality',
  'restaurant': 'Hospitality',
  'hotel': 'Hospitality',
  'manufacturing': 'Manufacturing',
  'factory': 'Manufacturing',
  'retail': 'Retail',
  'shop': 'Retail',
  'transport': 'Transport',
  'logistics': 'Transport',
  'health': 'Healthcare',
  'medical': 'Healthcare',
  'education': 'Education',
  'school': 'Education'
};

export class PDFParsingService {
  /**
   * Parse PDF document and extract award information
   */
  async parsePDFDocument(filePath: string, documentId: number): Promise<PDFParsingResult> {
    try {
      logger.info(`Starting PDF parsing for document ${documentId}`, { filePath });
      
      // Verify file exists
      if (!fs.existsSync(filePath)) {
        throw new PDFParsingError('PDF file not found');
      }
      
      // Read and parse PDF
      const dataBuffer = fs.readFileSync(filePath);
      const pdfData = await pdf(dataBuffer);
      
      if (!pdfData.text || pdfData.text.trim().length === 0) {
        throw new PDFParsingError('PDF contains no readable text');
      }
      
      logger.info(`PDF parsed successfully: ${pdfData.numpages} pages, ${pdfData.text.length} characters`);
      
      // Extract structured information
      const extractedData = await this.extractStructuredData(pdfData.text, documentId);
      
      // Calculate confidence score
      const confidenceScore = this.calculateConfidenceScore(extractedData, pdfData.text);
      
      const result: PDFParsingResult = {
        documentId,
        totalPages: pdfData.numpages,
        totalCharacters: pdfData.text.length,
        extractedAwards: extractedData.awards,
        extractedRules: extractedData.rules,
        extractedClassifications: extractedData.classifications,
        confidenceScore,
        processingTime: Date.now(),
        metadata: {
          fileSize: dataBuffer.length,
          parsingEngine: 'pdf-parse',
          extractionPatterns: Object.keys(PARSING_PATTERNS).length
        }
      };
      
      logBusinessEvent('pdf_parsing_completed', {
        documentId,
        result: {
          awards: result.extractedAwards.length,
          rules: result.extractedRules.length,
          classifications: result.extractedClassifications.length,
          confidenceScore: result.confidenceScore
        }
      });
      
      return result;
    } catch (error) {
      logger.error(`PDF parsing failed for document ${documentId}:`, error);
      
      if (error instanceof PDFParsingError) {
        throw error;
      }
      
      throw new PDFParsingError(`PDF parsing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
  
  /**
   * Extract structured data from PDF text
   */
  private async extractStructuredData(text: string, documentId: number): Promise<{
    awards: ExtractedAward[];
    rules: ExtractedRule[];
    classifications: ExtractedClassification[];
  }> {
    const awards = this.extractAwards(text);
    const classifications = this.extractClassifications(text);
    const rules = this.extractRules(text);
    
    logger.info(`Extracted data summary:`, {
      documentId,
      awards: awards.length,
      classifications: classifications.length,
      rules: rules.length
    });
    
    return { awards, classifications, rules };
  }
  
  /**
   * Extract award information from text
   */
  private extractAwards(text: string): ExtractedAward[] {
    const awards: ExtractedAward[] = [];
    
    // Extract award codes
    const codeMatches = Array.from(text.matchAll(PARSING_PATTERNS.awardCode));
    const titleMatches = Array.from(text.matchAll(PARSING_PATTERNS.awardTitle));
    const effectiveDateMatches = Array.from(text.matchAll(PARSING_PATTERNS.effectiveDate));
    
    // Determine industry from text content
    const industry = this.determineIndustry(text);
    
    if (codeMatches.length > 0 || titleMatches.length > 0) {
      const award: ExtractedAward = {
        code: codeMatches[0]?.[1] ? `MA${codeMatches[0][1].padStart(6, '0')}` : 'UNKNOWN',
        title: titleMatches[0]?.[1]?.trim() || 'Extracted Award',
        description: this.extractDescription(text),
        industry,
        effectiveDate: effectiveDateMatches[0]?.[1] ? this.parseDate(effectiveDateMatches[0][1]) : null,
        status: 'active',
        confidence: this.calculateAwardConfidence(codeMatches, titleMatches, text)
      };
      
      awards.push(award);
    }
    
    return awards;
  }
  
  /**
   * Extract classification information from text
   */
  private extractClassifications(text: string): ExtractedClassification[] {
    const classifications: ExtractedClassification[] = [];
    
    const levelMatches = Array.from(text.matchAll(PARSING_PATTERNS.classificationLevel));
    const wageMatches = Array.from(text.matchAll(PARSING_PATTERNS.wageRate));
    
    // Group levels with their corresponding wage rates
    const levelWagePairs = this.pairLevelsWithWages(text, levelMatches, wageMatches);
    
    levelWagePairs.forEach((pair, index) => {
      const classification: ExtractedClassification = {
        level: pair.level,
        title: `${pair.level} Classification`,
        description: this.extractClassificationDescription(text, pair.level),
        minimumWage: pair.wage,
        conditions: this.extractClassificationConditions(text, pair.level),
        confidence: this.calculateClassificationConfidence(pair, text)
      };
      
      classifications.push(classification);
    });
    
    return classifications;
  }
  
  /**
   * Extract rule information from text
   */
  private extractRules(text: string): ExtractedRule[] {
    const rules: ExtractedRule[] = [];
    
    // Extract overtime rules
    const overtimeMatches = Array.from(text.matchAll(PARSING_PATTERNS.overtimeRate));
    overtimeMatches.forEach((match, index) => {
      const rate = parseFloat(match[1] || match[2] || '1.5');
      rules.push({
        category: 'overtime',
        subcategory: 'weekday',
        title: `Overtime Rate ${index + 1}`,
        description: this.extractRuleContext(text, match.index || 0),
        rate,
        rateType: 'percentage',
        calculationMethod: `hourly_rate * ${rate}`,
        conditions: this.extractRuleConditions(text, match.index || 0),
        confidence: 0.8
      });
    });
    
    // Extract penalty rates
    const penaltyMatches = Array.from(text.matchAll(PARSING_PATTERNS.penaltyRate));
    penaltyMatches.forEach((match, index) => {
      const rate = parseFloat(match[1] || match[2] || '1.25');
      rules.push({
        category: 'penalty_rate',
        subcategory: 'weekend',
        title: `Penalty Rate ${index + 1}`,
        description: this.extractRuleContext(text, match.index || 0),
        rate: rate > 10 ? rate / 100 + 1 : rate, // Convert percentage to multiplier
        rateType: 'percentage',
        calculationMethod: `hourly_rate * ${rate > 10 ? rate / 100 + 1 : rate}`,
        conditions: this.extractRuleConditions(text, match.index || 0),
        confidence: 0.75
      });
    });
    
    // Extract allowances
    const allowanceMatches = Array.from(text.matchAll(PARSING_PATTERNS.allowanceAmount));
    allowanceMatches.forEach((match, index) => {
      const amount = parseFloat(match[1].replace(/,/g, ''));
      rules.push({
        category: 'allowance',
        subcategory: 'daily',
        title: `Allowance ${index + 1}`,
        description: this.extractRuleContext(text, match.index || 0),
        rate: amount,
        rateType: 'fixed',
        calculationMethod: 'fixed_daily_rate',
        conditions: this.extractRuleConditions(text, match.index || 0),
        confidence: 0.85
      });
    });
    
    return rules;
  }
  
  /**
   * Determine industry from text content
   */
  private determineIndustry(text: string): string {
    const lowerText = text.toLowerCase();
    
    for (const [keyword, industry] of Object.entries(INDUSTRY_MAPPING)) {
      if (lowerText.includes(keyword)) {
        return industry;
      }
    }
    
    return 'General';
  }
  
  /**
   * Extract description from text
   */
  private extractDescription(text: string): string {
    const lines = text.split('\n');
    const descriptionLines = lines.slice(0, 10).filter(line => 
      line.trim().length > 20 && 
      !line.match(/^\d+\./) &&
      !line.match(/^[A-Z\s]+$/)
    );
    
    return descriptionLines.slice(0, 3).join(' ').trim().substring(0, 500);
  }
  
  /**
   * Pair classification levels with wage rates
   */
  private pairLevelsWithWages(text: string, levelMatches: RegExpMatchArray[], wageMatches: RegExpMatchArray[]): Array<{level: string, wage: number}> {
    const pairs: Array<{level: string, wage: number}> = [];
    
    levelMatches.forEach(levelMatch => {
      const levelIndex = levelMatch.index || 0;
      const level = levelMatch[1];
      
      // Find the closest wage rate after this level
      const nearbyWage = wageMatches.find(wageMatch => {
        const wageIndex = wageMatch.index || 0;
        return wageIndex > levelIndex && wageIndex < levelIndex + 500; // Within 500 characters
      });
      
      if (nearbyWage) {
        const wage = parseFloat(nearbyWage[1].replace(/,/g, ''));
        pairs.push({ level, wage });
      }
    });
    
    return pairs;
  }
  
  /**
   * Extract classification description
   */
  private extractClassificationDescription(text: string, level: string): string {
    const lines = text.split('\n');
    const levelLine = lines.findIndex(line => line.includes(level));
    
    if (levelLine >= 0 && levelLine < lines.length - 1) {
      return lines.slice(levelLine, levelLine + 3)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim()
        .substring(0, 200);
    }
    
    return `Classification level ${level}`;
  }
  
  /**
   * Extract classification conditions
   */
  private extractClassificationConditions(text: string, level: string): any {
    // This is a simplified implementation
    // In a real-world scenario, you'd have more sophisticated pattern matching
    return {
      level,
      extracted_from_pdf: true,
      requires_validation: true
    };
  }
  
  /**
   * Extract rule context around a match
   */
  private extractRuleContext(text: string, matchIndex: number): string {
    const contextStart = Math.max(0, matchIndex - 100);
    const contextEnd = Math.min(text.length, matchIndex + 200);
    
    return text.substring(contextStart, contextEnd)
      .replace(/\s+/g, ' ')
      .trim();
  }
  
  /**
   * Extract rule conditions
   */
  private extractRuleConditions(text: string, matchIndex: number): string {
    const context = this.extractRuleContext(text, matchIndex);
    
    // Look for common condition keywords
    const conditionKeywords = ['when', 'if', 'where', 'provided', 'subject to', 'except'];
    const foundConditions = conditionKeywords.filter(keyword => 
      context.toLowerCase().includes(keyword)
    );
    
    if (foundConditions.length > 0) {
      return `Conditions found: ${foundConditions.join(', ')}`;
    }
    
    return 'Standard conditions apply';
  }
  
  /**
   * Parse date string to ISO format
   */
  private parseDate(dateStr: string): string | null {
    try {
      const date = new Date(dateStr);
      return date.toISOString().split('T')[0];
    } catch {
      return null;
    }
  }
  
  /**
   * Calculate confidence scores
   */
  private calculateAwardConfidence(codeMatches: RegExpMatchArray[], titleMatches: RegExpMatchArray[], text: string): number {
    let confidence = 0.5; // Base confidence
    
    if (codeMatches.length > 0) confidence += 0.3;
    if (titleMatches.length > 0) confidence += 0.2;
    if (text.toLowerCase().includes('fair work')) confidence += 0.1;
    
    return Math.min(confidence, 1.0);
  }
  
  private calculateClassificationConfidence(pair: {level: string, wage: number}, text: string): number {
    let confidence = 0.6; // Base confidence
    
    if (pair.wage > 0) confidence += 0.2;
    if (pair.level.match(/^(Level|Grade|Class)\s*\d+/i)) confidence += 0.1;
    if (text.toLowerCase().includes('classification')) confidence += 0.1;
    
    return Math.min(confidence, 1.0);
  }
  
  private calculateConfidenceScore(extractedData: any, text: string): number {
    const { awards, rules, classifications } = extractedData;
    
    let totalConfidence = 0;
    let itemCount = 0;
    
    // Average confidence from all extracted items
    awards.forEach((award: ExtractedAward) => {
      totalConfidence += award.confidence;
      itemCount++;
    });
    
    classifications.forEach((classification: ExtractedClassification) => {
      totalConfidence += classification.confidence;
      itemCount++;
    });
    
    rules.forEach((rule: ExtractedRule) => {
      totalConfidence += rule.confidence;
      itemCount++;
    });
    
    if (itemCount === 0) return 0.3; // Low confidence if nothing extracted
    
    const averageConfidence = totalConfidence / itemCount;
    
    // Adjust based on text quality indicators
    let qualityMultiplier = 1.0;
    if (text.length < 1000) qualityMultiplier *= 0.8; // Short documents are less reliable
    if (text.includes('Fair Work Commission')) qualityMultiplier *= 1.1;
    if (text.includes('Modern Award')) qualityMultiplier *= 1.1;
    
    return Math.min(averageConfidence * qualityMultiplier, 1.0);
  }
  
  /**
   * Save parsing results to preview tables and return session ID
   */
  async saveParsingResults(result: PDFParsingResult): Promise<string> {
    try {
      let sessionId: string;
      
      await db.transaction(async (trx) => {
        // Create parsing session with preview data first
        sessionId = await parsingPreviewService.createParsingSession({
          documentId: result.documentId,
          extractedAwards: result.extractedAwards,
          extractedRules: result.extractedRules,
          extractedClassifications: result.extractedClassifications,
          confidenceScore: result.confidenceScore,
          totalPages: result.totalPages,
          processingTime: result.processingTime
        }, trx);
        
        // Update document parsing log with session token
        await trx('document_parsing_log')
          .where('id', result.documentId)
          .update({
            status: 'completed',
            parsed_at: new Date(),
            parsing_result: JSON.stringify({
              awards_found: result.extractedAwards.length,
              rules_extracted: result.extractedRules.length,
              classifications_found: result.extractedClassifications.length,
              confidence_score: result.confidenceScore,
              pages_processed: result.totalPages,
              processing_time_ms: result.processingTime,
              sessionToken: sessionId,
              hasReviewableSession: true,
              summary: `Successfully parsed ${result.totalPages} pages and extracted ${result.extractedAwards.length} awards, ${result.extractedRules.length} rules, and ${result.extractedClassifications.length} classifications with ${(result.confidenceScore * 100).toFixed(1)}% confidence.`
            }),
            updated_at: new Date()
          });
        

        
        logBusinessEvent('parsing_results_saved', {
          documentId: result.documentId,
          sessionId,
          itemsSaved: {
            awards: result.extractedAwards.length,
            rules: result.extractedRules.length,
            classifications: result.extractedClassifications.length
          }
        });
      });
      
      return sessionId;
    } catch (error) {
      logger.error(`Failed to save parsing results for document ${result.documentId}:`, error);
      throw error;
    }
  }
  
  /**
   * Handle parsing failure
   */
  async handleParsingFailure(documentId: number, error: Error): Promise<void> {
    try {
      await db('document_parsing_log')
        .where('id', documentId)
        .update({
          status: 'failed',
          error_message: error.message,
          updated_at: new Date()
        });
      
      logBusinessEvent('parsing_failed', {
        documentId,
        error: error.message
      });
    } catch (dbError) {
      logger.error(`Failed to update parsing failure status for document ${documentId}:`, dbError);
    }
  }
}

// Export singleton instance
export const pdfParsingService = new PDFParsingService();