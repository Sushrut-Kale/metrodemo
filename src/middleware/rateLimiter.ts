import rateLimit from 'express-rate-limit';
import { env } from '../config/environment';
import { RateLimitError } from '../utils/errors';

export const standardRateLimiter = rateLimit({
  windowMs: env.RATE_LIMIT_WINDOW_MS,
  max: env.RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res, next) => {
    next(new RateLimitError('Too many requests from this IP, please try again later.'));
  },
});

export const strictRateLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: env.NODE_ENV === 'test' ? 10000 : 30, // 30 req/min in production/staging; 10,000 in test
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Key by authenticated userId if available to avoid blocking shared campus/dormitory Wi-Fi NAT IPs
    const user = (req as any).user;
    return user?.uid || req.ip || 'anonymous';
  },
  handler: (req, res, next) => {
    next(new RateLimitError('Rate limit exceeded for sensitive operation.'));
  },
});
