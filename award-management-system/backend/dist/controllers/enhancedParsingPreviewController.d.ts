import { Request, Response } from 'express';
export declare class EnhancedParsingPreviewController {
    createSessionFromDocument(req: Request, res: Response): Promise<void>;
    createSession(req: Request, res: Response): Promise<void>;
    getSession(req: Request, res: Response): Promise<void>;
    updateItem(req: Request, res: Response): Promise<void>;
    batchOperation(req: Request, res: Response): Promise<void>;
    confirmSession(req: Request, res: Response): Promise<void>;
    cancelSession(req: Request, res: Response): Promise<void>;
    getSessionByDocument(req: Request, res: Response): Promise<void>;
    getSessionStats(req: Request, res: Response): Promise<void>;
}
export declare const enhancedParsingPreviewController: EnhancedParsingPreviewController;
//# sourceMappingURL=enhancedParsingPreviewController.d.ts.map