import * as Sentry from '@sentry/react';
import { env } from '../config/env';

export function initSentry(): void {
  if (!env.sentry.dsn) {
    console.warn('[SENTRY] DSN not configured, error tracking disabled');
    return;
  }

  Sentry.init({
    dsn: env.sentry.dsn,
    environment: env.sentry.environment,
    release: env.app.version,

    // Performance Monitoring
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({
        maskAllText: true, // Redact PII
        blockAllMedia: true,
      }),
    ],

    // Sample rate for performance monitoring
    tracesSampleRate: env.sentry.environment === 'production' ? 0.1 : 1.0,

    // Sample rate for session replay
    replaysSessionSampleRate: 0.1,
    replaysOnErrorSampleRate: 1.0, // Capture all sessions with errors

    // Ignore known errors
    ignoreErrors: [
      'ResizeObserver loop limit exceeded',
      'Non-Error promise rejection captured',
    ],

    // Filter sensitive data
    beforeSend(event) {
      // Redact sensitive data from error messages
      if (event.message) {
        event.message = redactSensitiveData(event.message);
      }

      // Remove sensitive request headers (cast to any to avoid type errors)
      if (event.request?.headers) {
        const headers = event.request.headers as Record<string, unknown>;
        headers.Authorization = undefined;
        headers.Cookie = undefined;
      }

      return event;
    },
  });

  console.log('[SENTRY] Initialized:', {
    environment: env.sentry.environment,
    release: env.app.version,
  });
}

function redactSensitiveData(message: string): string {
  // Redact tokens, emails, etc.
  return message
    .replace(
      /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g,
      '[EMAIL_REDACTED]',
    )
    .replace(/\b(Bearer|Token)\s+[\w-]+/g, '$1 [REDACTED]');
}
