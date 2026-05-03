import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export const asyncHandler = (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>) => 
  (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };

export const errorMiddleware = (err: Error | AppError, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof AppError) {
    logger.error('Application Error', { 
      statusCode: err.statusCode, 
      message: err.message,
      isOperational: err.isOperational 
    });
    return res.status(err.statusCode).json({ 
      success: false,
      error: { message: err.message, code: err.statusCode } 
    });
  }

  logger.error('Unexpected Error', { message: err.message, stack: err.stack });
  return res.status(500).json({ 
    success: false,
    error: { message: 'Internal server error', code: 500 } 
  });
};

export const notFoundMiddleware = (_req: Request, res: Response) => {
  res.status(404).json({ success: false, error: { message: 'Not found', code: 404 } });
};
