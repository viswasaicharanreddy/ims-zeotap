import rateLimit from 'express-rate-limit';

// Ingest endpoint: 1000 req/sec per IP
export const ingestRateLimiter = rateLimit({
  windowMs: 1000,
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many requests. Rate limit: 1000/sec. Implement backoff.',
    retryAfter: 1,
  },
});

// General API: 200 req/min per IP
export const apiRateLimiter = rateLimit({
  windowMs: 60_000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'API rate limit exceeded. Try again in 1 minute.' },
});
