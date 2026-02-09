import { Injectable, type LoggerService } from '@nestjs/common';
import { createLogger, format, type Logger, transports } from 'winston';

/**
 * Structured logger for dependency tracking operations
 * Logs in JSON format for easy parsing and searching
 */
@Injectable()
export class StructuredLoggerService implements LoggerService {
  private readonly logger: Logger;

  constructor() {
    this.logger = createLogger({
      format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.json(),
      ),
      transports: [
        new transports.Console({
          format: format.combine(format.colorize(), format.simple()),
        }),
        new transports.File({
          filename: 'logs/dependency-tracking.log',
          format: format.json(),
        }),
        new transports.File({
          filename: 'logs/dependency-tracking-error.log',
          level: 'error',
          format: format.json(),
        }),
      ],
    });
  }

  /**
   * Log informational message
   */
  log(
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.logger.info(message, { context, ...metadata });
  }

  /**
   * Log error message
   */
  error(
    message: string,
    trace?: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.logger.error(message, { context, trace, ...metadata });
  }

  /**
   * Log warning message
   */
  warn(
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.logger.warn(message, { context, ...metadata });
  }

  /**
   * Log debug message
   */
  debug(
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.logger.debug(message, { context, ...metadata });
  }

  /**
   * Log verbose message (maps to debug level in winston)
   */
  verbose(
    message: string,
    context?: string,
    metadata?: Record<string, unknown>,
  ): void {
    this.logger.debug(message, { context, ...metadata });
  }

  /**
   * Generate correlation ID for request tracing
   */
  generateCorrelationId(): string {
    return `req-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
  }

  /**
   * Redact sensitive data from log metadata
   */
  redactSensitiveData(data: Record<string, unknown>): Record<string, unknown> {
    const redacted = { ...data };

    // Redact work item titles and descriptions
    if ('title' in redacted && typeof redacted.title === 'string') {
      redacted.title = '[REDACTED]';
    }

    if ('description' in redacted && typeof redacted.description === 'string') {
      redacted.description = '[REDACTED]';
    }

    // Redact epic titles
    if ('epicTitle' in redacted && typeof redacted.epicTitle === 'string') {
      redacted.epicTitle = '[REDACTED]';
    }

    return redacted;
  }
}
