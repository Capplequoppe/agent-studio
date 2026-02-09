import * as Sentry from '@sentry/react';
import { env } from '../config/env';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogContext {
  [key: string]: unknown;
}

class Logger {
  private correlationId: string | null = null;

  setCorrelationId(id: string): void {
    this.correlationId = id;
  }

  debug(message: string, context?: LogContext): void {
    this.log('debug', message, context);
  }

  info(message: string, context?: LogContext): void {
    this.log('info', message, context);
  }

  warn(message: string, context?: LogContext): void {
    this.log('warn', message, context);
  }

  error(message: string, error?: Error, context?: LogContext): void {
    this.log('error', message, { ...context, error });

    if (error) {
      Sentry.captureException(error, {
        contexts: {
          custom: context,
        },
      });
    }
  }

  private log(level: LogLevel, message: string, context?: LogContext): void {
    const logData = {
      level,
      message,
      correlationId: this.correlationId,
      timestamp: new Date().toISOString(),
      ...context,
    };

    // Console output (always in development, errors/warnings in production)
    if (env.app.debugMode || level === 'error' || level === 'warn') {
      console[level === 'debug' ? 'log' : level]('[LOG]', logData);
    }

    // Send structured logs to backend for errors and warnings
    if (level === 'error' || level === 'warn') {
      this.sendToBackend(logData);
    }
  }

  private sendToBackend(logData: object): void {
    // Send logs to backend logging endpoint
    fetch(`${env.api.baseUrl}/logs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logData),
    }).catch(() => {
      // Silently fail if logging endpoint is unavailable
    });
  }
}

export const logger = new Logger();
