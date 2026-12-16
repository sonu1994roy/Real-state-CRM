import { HttpException, HttpStatus, Injectable, type NestMiddleware } from '@nestjs/common';

interface BucketState {
  count: number;
  resetAt: number;
}

/**
 * Sliding-window rate limiter protecting public submission, enquiry, and authentication endpoints.
 */
@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly buckets = new Map<string, BucketState>();
  private readonly windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000);
  private readonly maxRequests = Number(process.env.RATE_LIMIT_MAX ?? 60);

  use(
    req: { ip?: string; headers?: Record<string, string | string[] | undefined>; originalUrl?: string; url?: string },
    res: { setHeader?: (name: string, val: string) => void },
    next: () => void,
  ): void {
    const forwarded = req.headers?.['x-forwarded-for'];
    const clientIp =
      (Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0]?.trim()) ||
      req.ip ||
      'local';
    const routeKey = `${clientIp}:${req.originalUrl ?? req.url ?? 'default'}`;
    const now = Date.now();
    const current = this.buckets.get(routeKey);

    if (!current || now >= current.resetAt) {
      this.buckets.set(routeKey, { count: 1, resetAt: now + this.windowMs });
      res.setHeader?.('X-RateLimit-Remaining', String(this.maxRequests - 1));
      next();
      return;
    }

    current.count += 1;
    res.setHeader?.('X-RateLimit-Remaining', String(Math.max(0, this.maxRequests - current.count)));
    if (current.count > this.maxRequests) {
      throw new HttpException(
        {
          code: 'RATE_LIMIT_EXCEEDED',
          message: 'Too many requests. Please wait a moment before trying again.',
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    next();
  }
}
