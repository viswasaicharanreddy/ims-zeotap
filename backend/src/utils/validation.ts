import { z } from 'zod';
import { Request, Response, NextFunction } from 'express';
import { AppError, asyncHandler } from './errorHandler';

export const validateRequest = (schema: z.ZodSchema) =>
  asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.body = await schema.parseAsync(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const messages = error.errors.map(e => `${e.path.join('.')}: ${e.message}`);
        throw new AppError(400, `Validation failed: ${messages.join(', ')}`);
      }
      throw error;
    }
  });

// Common validation schemas
export const createSignalSchema = z.object({
  componentId: z.string().min(1),
  componentType: z.enum(['RDBMS', 'NOSQL', 'CACHE', 'API', 'QUEUE', 'MCP_HOST']),
  errorCode: z.string().min(1),
  message: z.string().min(1),
  severity: z.enum(['P0', 'P1', 'P2', 'P3']),
  metadata: z.record(z.unknown()).optional(),
});

export const updateStatusSchema = z.object({
  status: z.enum(['INVESTIGATING', 'RESOLVED', 'CLOSED']),
});

export const submitRCASchema = z.object({
  incidentStart: z.string().datetime(),
  incidentEnd: z.string().datetime(),
  rootCauseCategory: z.enum([
    'HARDWARE_FAILURE', 'SOFTWARE_BUG', 'NETWORK_ISSUE',
    'CAPACITY_LIMIT', 'CONFIGURATION_ERROR', 'HUMAN_ERROR',
    'THIRD_PARTY', 'UNKNOWN'
  ]),
  fixApplied: z.string().min(1),
  preventionSteps: z.string().min(1),
});
