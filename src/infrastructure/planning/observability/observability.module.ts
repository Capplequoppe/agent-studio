import { Module } from '@nestjs/common';
import { DependencyMetricsService } from './metrics.service.js';
import { StructuredLoggerService } from './structured-logger.service.js';

/**
 * Observability module for dependency tracking
 * Provides metrics and structured logging services
 */
@Module({
  providers: [DependencyMetricsService, StructuredLoggerService],
  exports: [DependencyMetricsService, StructuredLoggerService],
})
export class ObservabilityModule {}
