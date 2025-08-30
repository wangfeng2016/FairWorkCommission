"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PDFParsingError = exports.ConflictError = exports.NotFoundError = exports.ValidationError = void 0;
class ValidationError extends Error {
    constructor(message, field) {
        super(message);
        this.field = field;
        this.name = 'ValidationError';
    }
}
exports.ValidationError = ValidationError;
class NotFoundError extends Error {
    constructor(message) {
        super(message);
        this.name = 'NotFoundError';
    }
}
exports.NotFoundError = NotFoundError;
class ConflictError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ConflictError';
    }
}
exports.ConflictError = ConflictError;
class PDFParsingError extends Error {
    constructor(message, details) {
        super(message);
        this.details = details;
        this.name = 'PDFParsingError';
    }
}
exports.PDFParsingError = PDFParsingError;
//# sourceMappingURL=index.js.map