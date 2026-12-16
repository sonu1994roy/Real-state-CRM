import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';

@Catch()
export class GlobalHttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<{
      status: (code: number) => { json: (body: Record<string, unknown>) => void };
    }>();
    const request = ctx.getRequest<{ url?: string; originalUrl?: string }>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const rawBody = exception instanceof HttpException ? exception.getResponse() : null;
    const bodyObj =
      typeof rawBody === 'object' && rawBody !== null ? (rawBody as Record<string, unknown>) : {};

    const message =
      typeof rawBody === 'string'
        ? rawBody
        : bodyObj.message ?? (exception instanceof Error ? exception.message : 'Unexpected server error');

    response.status(status).json({
      success: false,
      statusCode: status,
      code:
        typeof bodyObj.code === 'string'
          ? bodyObj.code
          : status === 403
            ? 'FORBIDDEN'
            : status === 401
              ? 'UNAUTHORIZED'
              : status === 400
                ? 'VALIDATION_ERROR'
                : 'INTERNAL_ERROR',
      message,
      path: request.originalUrl ?? request.url ?? '/',
      timestamp: new Date().toISOString(),
    });
  }
}
