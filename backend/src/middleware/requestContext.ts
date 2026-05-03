import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export interface RequestWithId extends Request {
  requestId: string;
  startTime: number;
}

// Middleware to attach request ID for tracking
export const requestIdMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const requestId = req.headers['x-request-id'] as string || uuidv4();
  (req as RequestWithId).requestId = requestId;
  (req as RequestWithId).startTime = Date.now();
  next();
};

// Middleware for request/response logging
export const requestLoggingMiddleware = (req: Request, res: Response, next: NextFunction) => {
  const { requestId } = req as RequestWithId;
  
  const originalSend = res.send;
  res.send = function (data: any) {
    const duration = Date.now() - (req as RequestWithId).startTime;
    
    console.log({
      type: 'HTTP_REQUEST',
      requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      duration: `${duration}ms`,
      timestamp: new Date().toISOString(),
    });
    
    return originalSend.call(this, data);
  };
  
  next();
};

// Middleware to attach request metadata
export const metadataMiddleware = (req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Request-ID', (req as RequestWithId).requestId);
  res.setHeader('X-Response-Time', `${Date.now() - (req as RequestWithId).startTime}ms`);
  res.setHeader('X-API-Version', 'v1');
  next();
};
