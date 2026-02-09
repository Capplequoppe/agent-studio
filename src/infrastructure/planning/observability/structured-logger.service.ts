import * as fs from 'node:fs';
import * as path from 'node:path';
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
    // Get log directory from environment, default to ./logs
    const logDir = process.env.LOG_DIR || 'logs';

    // Ensure log directory exists
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    const logFile = path.join(logDir, 'dependency-tracking.log');
    const errorLogFile = path.join(logDir, 'dependency-tracking-error.log');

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
          filename: logFile,
          format: format.json(),
        }),
        new transports.File({
          filename: errorLogFile,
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
   * Redact sensitive data from log metadata (recursive)
   */
  redactSensitiveData(data: Record<string, unknown>): Record<string, unknown> {
    const sensitiveFields = new Set([
      'title',
      'description',
      'epicTitle',
      'workItemTitle',
      'name',
      'acceptanceCriteria',
      'body',
      'metadata',
    ]);

    const redact = (obj: unknown): unknown => {
      if (obj === null || obj === undefined) {
        return obj;
      }

      if (Array.isArray(obj)) {
        // Redact arrays of strings (e.g., acceptanceCriteria)
        return obj.map((item) =>
          typeof item === 'string' ? '[REDACTED]' : redact(item),
        );
      }

      if (typeof obj === 'object') {
        const redacted: Record<string, unknown> = {};
        for (const [key, value] of Object.entries(obj)) {
          if (sensitiveFields.has(key)) {
            // Redact sensitive fields
            if (typeof value === 'string') {
              redacted[key] = '[REDACTED]';
            } else if (Array.isArray(value)) {
              redacted[key] = value.map(() => '[REDACTED]');
            } else {
              redacted[key] = '[REDACTED]';
            }
          } else {
            // Recursively redact nested objects
            redacted[key] = redact(value);
          }
        }
        return redacted;
      }

      return obj;
    };

    return redact(data) as Record<string, unknown>;
  }
}
