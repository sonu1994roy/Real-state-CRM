import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';

const STATUS_ERROR_CODES: Record<number, string> = {
  400: 'VALIDATION_ERROR',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  423: 'ACCOUNT_BLOCKED',
  429: 'RATE_LIMIT_EXCEEDED',
};

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalHttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<{
      status: (code: number) => { json: (body: Record<string, unknown>) => void };
      setHeader?: (name: string, value: string) => void;
    }>();
    const request = ctx.getRequest<{ url?: string; originalUrl?: string; method?: string }>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const rawBody = exception instanceof HttpException ? exception.getResponse() : null;
    const bodyObj =
      typeof rawBody === 'object' && rawBody !== null ? (rawBody as Record<string, unknown>) : {};

    const rawMessage =
      typeof rawBody === 'string'
        ? rawBody
        : bodyObj.message ?? (exception instanceof Error ? exception.message : 'Unexpected server error');

    const validationErrors = Array.isArray(rawMessage) ? rawMessage.map(String) : undefined;
    const message = Array.isArray(rawMessage)
      ? validationErrors?.join('; ') || 'Validation failed'
      : status >= 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : String(rawMessage);

    const code =
      typeof bodyObj.code === 'string'
        ? bodyObj.code
        : STATUS_ERROR_CODES[status] ?? 'INTERNAL_ERROR';

    if (status >= 500) {
      this.logger.error(
        `${request.method ?? 'HTTP'} ${request.originalUrl ?? request.url ?? '/'} failed (${status}): ${
          exception instanceof Error ? exception.message : String(exception)
        }`,
      );
    }

    if (typeof bodyObj.retryAfterSeconds === 'number') {
      response.setHeader?.('Retry-After', String(bodyObj.retryAfterSeconds));
    }

    response.status(status).json({
      success: false,
      statusCode: status,
      code,
      message,
      ...(validationErrors ? { errors: validationErrors } : {}),
      ...(typeof bodyObj.retryAfterSeconds === 'number'
        ? { retryAfterSeconds: bodyObj.retryAfterSeconds }
        : {}),
      path: request.originalUrl ?? request.url ?? '/',
      timestamp: new Date().toISOString(),
    });
  }
}
