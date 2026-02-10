import * as Sentry from '@sentry/react';
import { type Metric, onCLS, onINP, onLCP, onTTFB } from 'web-vitals';

export function initWebVitals(): void {
  onCLS(sendToAnalytics);
  onINP(sendToAnalytics); // INP replaced FID in web-vitals v5
  onLCP(sendToAnalytics);
  onTTFB(sendToAnalytics);
}

function sendToAnalytics(metric: Metric): void {
  // Send to Sentry
  Sentry.metrics.distribution(metric.name, metric.value, {
    unit: 'millisecond',
  });

  // Log to console in development
  if (import.meta.env.DEV) {
    console.log('[WEB_VITALS]', metric.name, metric.value, metric.rating);
  }
}
