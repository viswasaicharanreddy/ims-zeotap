import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errorHandler';
import { HTTP_STATUS } from '../utils/constants';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: 'admin' | 'user' | 'viewer';
  };
}

// Mock JWT verification (replace with actual JWT logic in production)
export const authMiddleware = async (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    // For development, allow requests with API key header or skip auth
    const apiKey = req.headers['x-api-key'] as string;
    if (!token && !apiKey && process.env.NODE_ENV === 'development') {
      (req as AuthenticatedRequest).user = {
        id: 'dev-user',
        email: 'dev@ims.local',
        role: 'admin',
      };
      return next();
    }
    
    if (!token && !apiKey) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, 'Missing authentication token');
    }
    
    // Placeholder for token verification
    (req as AuthenticatedRequest).user = {
      id: 'user-1',
      email: 'user@ims.local',
      role: 'admin',
    };
    
    next();
  } catch (error) {
    next(error);
  }
};

// Role-based access control
export const authorize = (...allowedRoles: string[]) => 
  (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError(HTTP_STATUS.UNAUTHORIZED, 'Not authenticated');
    }
    
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(HTTP_STATUS.FORBIDDEN, `Insufficient permissions. Required roles: ${allowedRoles.join(', ')}`);
    }
    
    next();
  };
