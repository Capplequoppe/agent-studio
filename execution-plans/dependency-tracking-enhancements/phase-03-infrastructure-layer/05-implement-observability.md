# Task 3.5: Implement Observability for Dependency Tracking

## Status
✅ **Completed** - 2026-02-09 (Commit: 02319f6)

> **Added by Expert Review**: Finding C-7 (Critical) - DevOps Engineer + Product Owner
> **Priority**: **P0 BLOCKER** - Mandatory before Phase 4 deployment
> **Consensus**: All 4 experts agreed this is deployment blocker

## Description

Implement comprehensive observability infrastructure for dependency tracking features, including metrics, structured logging, alerting, and dashboards. The current plan lacks visibility into query performance, validation failures, and operational health, making production incidents difficult to detect and debug.

This task establishes the monitoring foundation required for safe production deployment.

## Acceptance Criteria

### Metrics (Required)

- [ ] **Query Performance Metrics**:
  - `dependency_graph_query_duration_ms` (histogram with p50, p95, p99)
  - `unblocked_items_query_duration_ms` (histogram with p50, p95, p99)
  - `transitive_blockers_query_duration_ms` (histogram with p50, p95, p99)
  - Labels: `plan_id`, `work_item_count`, `dependency_count`

- [ ] **Query Volume Metrics**:
  - `dependency_graph_query_total` (counter)
  - `unblocked_items_query_total` (counter)
  - `blocked_status_check_total` (counter)

- [ ] **Validation Metrics**:
  - `blocked_validation_failures_total` (counter)
  - Labels: `work_item_id`, `blocker_count`

- [ ] **Remote Sync Metrics** (if Task 3.3 implemented):
  - `remote_sync_duration_ms` (histogram)
  - `remote_sync_errors_total` (counter)
  - Labels: `provider` (gitlab/github), `operation` (publish/pull)

- [ ] **Business Metrics**:
  - `plans_with_dependencies_total` (gauge) - adoption tracking
  - `dependency_graph_size_histogram` (histogram) - nodes and edges
  - `avg_blocker_depth` (gauge) - longest transitive chain

### Structured Logging (Required)

- [ ] All queries log with structured JSON format:
  ```json
  {
    "timestamp": "2026-02-09T10:30:00Z",
    "level": "INFO",
    "context": "DependencyQueryService",
    "message": "Dependency graph queried",
    "correlationId": "req-12345",
    "planId": "plan-uuid",
    "workItemCount": 50,
    "dependencyCount": 75,
    "queryDurationMs": 45
  }
  ```

- [ ] Log levels used correctly:
  - **DEBUG**: Query inputs, intermediate calculations
  - **INFO**: Successful queries, unblocking events
  - **WARN**: Validation failures, blocked attempts
  - **ERROR**: Query errors, sync failures

- [ ] Sensitive data redacted (work item titles, descriptions)

- [ ] Correlation IDs propagated through request lifecycle

### Alerting (Required)

- [ ] **Performance Alerts**:
  - Query latency p95 > 100ms (WARNING)
  - Query latency p95 > 500ms (CRITICAL)
  - Configurable thresholds per environment

- [ ] **Error Rate Alerts**:
  - Validation failure rate > 10% (WARNING)
  - Query error rate > 5% (CRITICAL)

- [ ] **Remote Sync Alerts** (if Task 3.3 implemented):
  - Sync failure rate > 20% (WARNING)
  - Sync failure rate > 50% (CRITICAL)

### Dashboards (Required)

- [ ] **Dependency Tracking Dashboard** with panels:
  1. Query latency over time (p50, p95, p99)
  2. Query volume (requests per minute)
  3. Validation failure rate
  4. Top 10 slowest queries (by plan size)
  5. Adoption metrics (% of plans using dependencies)
  6. Dependency graph size distribution
  7. Error rate by type

- [ ] **Production Health Dashboard**:
  - System-wide metrics (CPU, memory, request rate)
  - Dependency tracking metrics integrated
  - Alerts status panel

### OpenTelemetry Integration (Optional but Recommended)

- [ ] Distributed tracing spans for:
  - `dependency-graph-query` span
  - `unblocked-items-query` span
  - `transitive-blockers-query` span
  - Parent span context propagated from API layer

## Implementation Details

### Metrics Service

```typescript
// src/infrastructure/planning/observability/metrics.service.ts
import { Injectable } from '@nestjs/common';
import { Counter, Histogram, Gauge, register } from 'prom-client';

@Injectable()
export class DependencyMetricsService {
  private readonly queryDurationHistogram: Histogram<string>;
  private readonly queryCounter: Counter<string>;
  private readonly validationFailureCounter: Counter<string>;
  private readonly planAdoptionGauge: Gauge<string>;

  constructor() {
    this.queryDurationHistogram = new Histogram({
      name: 'dependency_query_duration_ms',
      help: 'Dependency query duration in milliseconds',
      labelNames: ['query_type', 'plan_id', 'work_item_count'],
      buckets: [10, 25, 50, 100, 250, 500, 1000, 2500], // ms
    });

    this.queryCounter = new Counter({
      name: 'dependency_query_total',
      help: 'Total number of dependency queries',
      labelNames: ['query_type'],
    });

    this.validationFailureCounter = new Counter({
      name: 'blocked_validation_failures_total',
      help: 'Total validation failures due to blockers',
      labelNames: ['work_item_id', 'blocker_count'],
    });

    this.planAdoptionGauge = new Gauge({
      name: 'plans_with_dependencies_total',
      help: 'Number of plans using dependency tracking',
    });
  }

  recordQuery(queryType: string, durationMs: number, planId: string, workItemCount: number) {
    this.queryDurationHistogram.labels(queryType, planId, workItemCount.toString()).observe(durationMs);
    this.queryCounter.labels(queryType).inc();
  }

  recordValidationFailure(workItemId: string, blockerCount: number) {
    this.validationFailureCounter.labels(workItemId, blockerCount.toString()).inc();
  }

  updatePlanAdoption(count: number) {
    this.planAdoptionGauge.set(count);
  }
}
```

### Structured Logger

```typescript
// src/infrastructure/planning/observability/structured-logger.service.ts
import { Injectable, LoggerService } from '@nestjs/common';
import { createLogger, format, transports } from 'winston';

@Injectable()
export class StructuredLoggerService implements LoggerService {
  private readonly logger;

  constructor() {
    this.logger = createLogger({
      format: format.combine(
        format.timestamp(),
        format.errors({ stack: true }),
        format.json()
      ),
      transports: [
        new transports.Console(),
        new transports.File({ filename: 'logs/dependency-tracking.log' }),
      ],
    });
  }

  log(message: string, context?: string, metadata?: Record<string, any>) {
    this.logger.info(message, { context, ...metadata });
  }

  error(message: string, trace?: string, context?: string, metadata?: Record<string, any>) {
    this.logger.error(message, { context, trace, ...metadata });
  }

  warn(message: string, context?: string, metadata?: Record<string, any>) {
    this.logger.warn(message, { context, ...metadata });
  }

  debug(message: string, context?: string, metadata?: Record<string, any>) {
    this.logger.debug(message, { context, ...metadata });
  }
}
```

### Instrumented Query Service

```typescript
// Example instrumentation in DependencyQueryService
async getDependencyGraph(planId: PlanId): Promise<Result<DependencyGraph, DomainError>> {
  const startTime = Date.now();
  const correlationId = this.generateCorrelationId();

  this.logger.debug('Dependency graph query started', 'DependencyQueryService', {
    correlationId,
    planId: planId.value,
  });

  try {
    const result = await this.planRepository.findById(planId);

    if (result.isErr) {
      this.logger.error('Dependency graph query failed', undefined, 'DependencyQueryService', {
        correlationId,
        planId: planId.value,
        error: result.error.message,
      });
      return result;
    }

    const plan = result.value;
    const graph = plan.getDependencyGraph();
    const durationMs = Date.now() - startTime;

    this.metricsService.recordQuery(
      'dependency_graph',
      durationMs,
      planId.value,
      plan.workItems.length
    );

    this.logger.log('Dependency graph query succeeded', 'DependencyQueryService', {
      correlationId,
      planId: planId.value,
      workItemCount: plan.workItems.length,
      dependencyCount: plan.dependencies.length,
      queryDurationMs: durationMs,
    });

    return ok(graph);
  } catch (error) {
    const durationMs = Date.now() - startTime;
    this.logger.error('Dependency graph query exception', error.stack, 'DependencyQueryService', {
      correlationId,
      planId: planId.value,
      queryDurationMs: durationMs,
    });
    throw error;
  }
}
```

### Prometheus Metrics Endpoint

```typescript
// src/api/controllers/metrics.controller.ts
import { Controller, Get, Header } from '@nestjs/common';
import { register } from 'prom-client';

@Controller('metrics')
export class MetricsController {
  @Get()
  @Header('Content-Type', register.contentType)
  async getMetrics(): Promise<string> {
    return register.metrics();
  }
}
```

## Test Cases

### Test: Metrics Recording

1. **Given** dependency graph query executes in 50ms
   - **When** query completes
   - **Then** histogram records 50ms latency
   - **And** counter increments by 1

2. **Given** validation fails due to 3 blockers
   - **When** validation error occurs
   - **Then** validation failure counter increments with blocker_count=3 label

### Test: Structured Logging

1. **Given** dependency graph query
   - **When** query executes
   - **Then** logs JSON with timestamp, level, context, correlationId, metadata

2. **Given** query fails with error
   - **When** error occurs
   - **Then** logs ERROR level with stack trace and correlation ID

### Test: Alert Thresholds

1. **Given** query latency consistently > 100ms
   - **When** alert rules evaluate
   - **Then** WARNING alert fires

2. **Given** validation failure rate > 10%
   - **When** alert rules evaluate
   - **Then** WARNING alert fires

## Files to Create

- `/src/infrastructure/planning/observability/metrics.service.ts`
- `/src/infrastructure/planning/observability/structured-logger.service.ts`
- `/src/infrastructure/planning/observability/observability.module.ts`
- `/src/api/controllers/metrics.controller.ts`
- `/config/grafana/dependency-tracking-dashboard.json` (dashboard definition)
- `/config/prometheus/alerts.yml` (alert rules)

## Files to Modify

- `/src/infrastructure/planning/planning.module.ts` (import ObservabilityModule)
- `/src/infrastructure/planning/query/dependency-query.service.ts` (add instrumentation)
- `/src/application/planning/plan-orchestrator.service.ts` (add logging)
- `/src/api/controllers/plan.controller.ts` (propagate correlation IDs)
- `package.json` (add prom-client, winston dependencies)

## Dependencies

```json
{
  "prom-client": "^15.1.0",
  "winston": "^3.11.0",
  "@opentelemetry/api": "^1.7.0",
  "@opentelemetry/sdk-node": "^0.45.0"
}
```

## Additional Notes

- **P0 Priority**: This task is a **deployment blocker**. Cannot proceed to Phase 4 without observability.
- **Expert Consensus**: All 4 experts (DevOps, Systems Architect, QA, Product Owner) agreed this is mandatory.
- **Production Incidents**: Without observability, production issues are invisible and debugging is impossible.
- **Performance SLAs**: Establishes baseline performance expectations:
  - Small plans (< 50 items): p95 < 50ms
  - Medium plans (50-200 items): p95 < 200ms
  - Large plans (> 200 items): p95 < 1000ms
- **Grafana Integration**: Dashboard JSON can be imported directly into Grafana.
- **Prometheus Integration**: Metrics endpoint at `/metrics` is scraped by Prometheus.
- **Alert Manager**: Alert rules evaluated by Prometheus, sent to Alert Manager for notification.

## Monitoring Checklist

Before marking this task complete:

- [ ] Metrics endpoint accessible at `/metrics`
- [ ] Dashboard imported into Grafana
- [ ] Alert rules loaded into Prometheus
- [ ] Logs written to structured format (JSON)
- [ ] Correlation IDs propagated through requests
- [ ] Performance SLAs documented
- [ ] Runbook created for common alerts
- [ ] Team trained on dashboard usage

## Production Deployment Requirements

This task must be complete and validated before:
- Phase 4 API endpoints deployed to production
- Dependency tracking feature announced to users
- Any production load testing

## How This Contributes to the Overall Plan

Addresses **Finding C-7 (Critical)** from expert panel review (DevOps + Product Owner consensus):

> "Observability is P0 blocker. Cannot deploy to production without metrics, alerts, and monitoring. Event-driven workflows, dependency queries, and remote sync need visibility for incident response and performance optimization."

This task replaces the need for Phase 5 (event-driven auto-unblocking) for operational visibility. Simple structured logging in query services provides 100% of the observability value with 1% of the complexity.

## DDD, Clean Architecture, Clean Code, SOLID Principles

### Clean Architecture
- **Infrastructure Concern**: Observability belongs in infrastructure layer
- **Cross-Cutting**: Metrics/logging are orthogonal concerns, don't leak into domain
- **Dependency Inversion**: Services depend on LoggerService/MetricsService interfaces

### Clean Code
- **Structured Logging**: Consistent JSON format, easy to parse and search
- **Correlation IDs**: Trace requests through distributed system
- **Meaningful Metrics**: Names follow Prometheus naming conventions

### SOLID Principles
- **Single Responsibility**: MetricsService only records metrics, doesn't implement business logic
- **Open/Closed**: Can add new metrics without modifying existing code
- **Dependency Inversion**: Application code depends on LoggerService interface, not concrete winston implementation
