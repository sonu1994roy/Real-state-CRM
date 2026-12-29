import { HttpException, HttpStatus, Injectable, type NestMiddleware } from '@nestjs/common';

interface BucketState {
  count: number;
  resetAt: number;
}

const STRICT_AUTH_PATHS = [
  '/auth/login',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/otp/send',
  '/auth/otp/verify',
  '/auth/change-password',
];

const PUBLIC_FORM_PATHS = ['/auth/register', '/public/enquiries', '/public/submissions', '/public/post-property', '/public/uae/'];

/**
 * Sliding-window rate limiter protecting authentication, password recovery, OTP, and public capture routes.
 */
@Injectable()
export class RateLimitMiddleware implements NestMiddleware {
  private readonly buckets = new Map<string, BucketState>();
  private readonly windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? 60_000);
  private readonly authMax = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 15);
  private readonly publicMax = Number(process.env.PUBLIC_RATE_LIMIT_MAX ?? 30);
  private readonly defaultMax = Number(process.env.RATE_LIMIT_MAX ?? 60);

  private resolveLimit(path: string): number {
    if (STRICT_AUTH_PATHS.some((p) => path.includes(p))) return this.authMax;
    if (PUBLIC_FORM_PATHS.some((p) => path.includes(p))) return this.publicMax;
    return this.defaultMax;
  }

  private pruneExpired(now: number): void {
    if (this.buckets.size < 2000) return;
    for (const [key, state] of this.buckets.entries()) {
      if (now >= state.resetAt) this.buckets.delete(key);
    }
  }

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
    const rawPath = (req.originalUrl ?? req.url ?? 'default').split('?')[0]?.toLowerCase().replace(/\/$/u, '') ?? 'default';
    const maxRequests = this.resolveLimit(rawPath);
    const routeKey = `${rawPath.includes('/public/uae/') ? req.ip ?? 'local' : clientIp}:${rawPath}`;
    const now = Date.now();
    this.pruneExpired(now);

    const current = this.buckets.get(routeKey);
    res.setHeader?.('X-RateLimit-Limit', String(maxRequests));

    if (!current || now >= current.resetAt) {
      this.buckets.set(routeKey, { count: 1, resetAt: now + this.windowMs });
      res.setHeader?.('X-RateLimit-Remaining', String(Math.max(0, maxRequests - 1)));
      next();
      return;
    }

    current.count += 1;
    res.setHeader?.('X-RateLimit-Remaining', String(Math.max(0, maxRequests - current.count)));
    if (current.count > maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      res.setHeader?.('Retry-After', String(retryAfterSeconds));
      throw new HttpException(
        {
          code: 'RATE_LIMIT_EXCEEDED',
          message: `Too many requests. Please wait ${retryAfterSeconds}s before trying again.`,
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    next();
  }
}
