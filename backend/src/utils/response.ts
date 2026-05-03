// Response wrapper for consistent API responses
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code: number;
    details?: Record<string, any>;
  };
  metadata?: {
    timestamp: string;
    version: string;
    requestId: string;
  };
}

export const successResponse = <T>(data: T, requestId: string): ApiResponse<T> => ({
  success: true,
  data,
  metadata: {
    timestamp: new Date().toISOString(),
    version: process.env.API_VERSION || '1.0.0',
    requestId,
  },
});

export const errorResponse = (message: string, code: number, requestId: string, details?: Record<string, any>): ApiResponse<null> => ({
  success: false,
  error: {
    message,
    code,
    details,
  },
  metadata: {
    timestamp: new Date().toISOString(),
    version: process.env.API_VERSION || '1.0.0',
    requestId,
  },
});

// Pagination utilities
export interface PaginationParams {
  page: number;
  limit: number;
  offset: number;
}

export const parsePaginationParams = (page?: string | number, limit?: string | number): PaginationParams => {
  const p = Math.max(1, parseInt(String(page || 1)));
  const l = Math.min(100, Math.max(1, parseInt(String(limit || 20))));
  return {
    page: p,
    limit: l,
    offset: (p - 1) * l,
  };
};

// Sorting utilities
export interface SortParams {
  sortBy: string;
  sortOrder: 'ASC' | 'DESC';
}

export const parseSortParams = (sortBy?: string, sortOrder?: string): SortParams => ({
  sortBy: sortBy || 'created_at',
  sortOrder: (sortOrder?.toUpperCase() === 'DESC' ? 'DESC' : 'ASC') as 'ASC' | 'DESC',
});
