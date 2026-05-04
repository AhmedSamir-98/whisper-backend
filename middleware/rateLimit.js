import { RateLimitHit } from '../models/RateLimitHit.js';
import { HttpError } from './errorHandler.js';

export function rateLimit({ max, windowMs, keyFn }) {
  return async function rateLimitMiddleware(req, _res, next) {
    try {
      const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);
      const key = keyFn(req);
      
      const hit = await RateLimitHit.findOneAndUpdate(
        { key, windowStart },
        { $inc: { count: 1 } },
        { upsert: true, new: true }
      );
      
      if (hit.count > max) {
        throw new HttpError(429, 'Too many requests');
      }
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function clientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}
