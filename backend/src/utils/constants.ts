// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
  SERVICE_UNAVAILABLE: 503,
} as const;

// API versioning
export const API_VERSION = 'v1';

// Cache keys
export const CACHE_KEYS = {
  DASHBOARD_STATE: 'dashboard:state',
  WORK_ITEM: (id: string) => `work_item:${id}`,
  SIGNALS: (workItemId: string) => `signals:${workItemId}`,
  RECENT_ITEMS: 'recent:work_items',
  STATS: 'stats:all',
} as const;

// Cache TTLs (in seconds)
export const CACHE_TTL = {
  SHORT: 10,
  MEDIUM: 60,
  LONG: 3600,
  VERY_LONG: 86400,
} as const;

// Rate limiting
export const RATE_LIMITS = {
  INGEST: {
    windowMs: 60000, // 1 minute
    max: 1000, // 1000 requests per IP
  },
  API: {
    windowMs: 60000,
    max: 100,
  },
  AUTH: {
    windowMs: 900000, // 15 minutes
    max: 5,
  },
} as const;

// Timeouts (in milliseconds)
export const TIMEOUTS = {
  DB_QUERY: 5000,
  EXTERNAL_API: 10000,
  SIGNAL_PROCESSING: 50,
  PIPELINE_DRAIN: 50,
} as const;

// Feature flags
export const FEATURES = {
  ENABLE_ANALYTICS: true,
  ENABLE_EMAIL_ALERTS: false,
  ENABLE_SLACK_INTEGRATION: false,
  ENABLE_HISTORICAL_DATA_EXPORT: false,
} as const;

// Pagination defaults
export const PAGINATION = {
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
} as const;

// Ring buffer configuration
export const RING_BUFFER_CONFIG = {
  MAX_SIZE: 50000,
  DRAIN_INTERVAL: 50, // milliseconds
  BACKPRESSURE_THRESHOLD: 0.9, // 90% full
} as const;

// Signal processing
export const SIGNAL_PROCESSING = {
  DEBOUNCE_WINDOW: 10000, // 10 seconds
  BATCH_SIZE: 100,
} as const;
