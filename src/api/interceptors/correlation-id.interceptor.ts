import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { v4 as uuidv4 } from 'uuid';

export const CORRELATION_ID_HEADER = 'x-correlation-id';
export const CORRELATION_ID_KEY = 'correlationId';

/**
 * Interceptor to extract or generate correlation IDs for request tracing
 *
 * Behavior:
 * - Extracts X-Correlation-ID from incoming request headers
 * - Generates a new UUID if header is missing
 * - Stores correlation ID in request object for access by services
 * - Adds X-Correlation-ID to response headers
 */
@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();

    // Extract or generate correlation ID
    const correlationId =
      (request.headers[CORRELATION_ID_HEADER] as string) || uuidv4();

    // Store in request object for access by controllers/services
    (request as Record<string, unknown>)[CORRELATION_ID_KEY] = correlationId;

    // Add to response headers
    response.setHeader(CORRELATION_ID_HEADER, correlationId);

    return next.handle().pipe(
      tap(() => {
        // Correlation ID is already in response headers
      }),
    );
  }
}
