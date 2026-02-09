import { Injectable } from '@nestjs/common';
import {
  Counter,
  Gauge,
  Histogram,
  type Registry,
  register,
} from 'prom-client';

@Injectable()
export class DependencyMetricsService {
  private readonly queryDurationHistogram: Histogram<string>;
  private readonly queryCounter: Counter<string>;
  private readonly queryErrorCounter: Counter<string>;
  private readonly validationFailureCounter: Counter<string>;
  private readonly planAdoptionGauge: Gauge<string>;
  private readonly remoteSyncDurationHistogram: Histogram<string>;
  private readonly remoteSyncErrorCounter: Counter<string>;
  private readonly dependencyGraphSizeHistogram: Histogram<string>;
  private readonly avgBlockerDepthGauge: Gauge<string>;

  constructor(private readonly registry: Registry = register) {
    // Query duration metrics
    this.queryDurationHistogram = new Histogram({
      name: 'dependency_query_duration_ms',
      help: 'Dependency query duration in milliseconds',
      labelNames: ['query_type', 'plan_id', 'work_item_count'],
      buckets: [10, 25, 50, 100, 250, 500, 1000, 2500], // ms
      registers: [this.registry],
    });

    // Query volume metrics
    this.queryCounter = new Counter({
      name: 'dependency_query_total',
      help: 'Total number of dependency queries',
      labelNames: ['query_type'],
      registers: [this.registry],
    });

    // Query error metrics
    this.queryErrorCounter = new Counter({
      name: 'dependency_query_errors_total',
      help: 'Total number of dependency query errors',
      labelNames: ['query_type', 'error_type'],
      registers: [this.registry],
    });

    // Validation failure metrics
    this.validationFailureCounter = new Counter({
      name: 'blocked_validation_failures_total',
      help: 'Total validation failures due to blockers',
      labelNames: ['work_item_id', 'blocker_count'],
      registers: [this.registry],
    });

    // Plan adoption metrics
    this.planAdoptionGauge = new Gauge({
      name: 'plans_with_dependencies_total',
      help: 'Number of plans using dependency tracking',
      registers: [this.registry],
    });

    // Remote sync metrics
    this.remoteSyncDurationHistogram = new Histogram({
      name: 'remote_sync_duration_ms',
      help: 'Remote sync operation duration in milliseconds',
      labelNames: ['provider', 'operation'],
      buckets: [100, 250, 500, 1000, 2500, 5000, 10000], // ms
      registers: [this.registry],
    });

    this.remoteSyncErrorCounter = new Counter({
      name: 'remote_sync_errors_total',
      help: 'Total number of remote sync errors',
      labelNames: ['provider', 'operation'],
      registers: [this.registry],
    });

    // Business metrics
    this.dependencyGraphSizeHistogram = new Histogram({
      name: 'dependency_graph_size',
      help: 'Dependency graph size (nodes and edges)',
      labelNames: ['metric_type'], // 'nodes' or 'edges'
      buckets: [5, 10, 25, 50, 100, 250, 500, 1000],
      registers: [this.registry],
    });

    this.avgBlockerDepthGauge = new Gauge({
      name: 'avg_blocker_depth',
      help: 'Average depth of blocker chains (longest transitive chain)',
      registers: [this.registry],
    });
  }

  /**
   * Record a dependency query execution
   */
  recordQuery(
    queryType: 'dependency_graph' | 'unblocked_items' | 'transitive_blockers',
    durationMs: number,
    planId: string,
    workItemCount: number,
  ): void {
    this.queryDurationHistogram
      .labels(queryType, planId, workItemCount.toString())
      .observe(durationMs);
    this.queryCounter.labels(queryType).inc();
  }

  /**
   * Record a dependency query error
   */
  recordQueryError(
    queryType:
      | 'dependency_graph'
      | 'unblocked_items'
      | 'transitive_blockers'
      | 'blocked_status',
    errorType: string,
  ): void {
    this.queryErrorCounter.labels(queryType, errorType).inc();
  }

  /**
   * Record a validation failure due to blockers
   */
  recordValidationFailure(workItemId: string, blockerCount: number): void {
    this.validationFailureCounter
      .labels(workItemId, blockerCount.toString())
      .inc();
  }

  /**
   * Update the count of plans using dependency tracking
   */
  updatePlanAdoption(count: number): void {
    this.planAdoptionGauge.set(count);
  }

  /**
   * Record a remote sync operation
   */
  recordRemoteSync(
    provider: 'gitlab' | 'github',
    operation: 'publish' | 'pull' | 'sync',
    durationMs: number,
  ): void {
    this.remoteSyncDurationHistogram
      .labels(provider, operation)
      .observe(durationMs);
  }

  /**
   * Record a remote sync error
   */
  recordRemoteSyncError(
    provider: 'gitlab' | 'github',
    operation: 'publish' | 'pull' | 'sync',
  ): void {
    this.remoteSyncErrorCounter.labels(provider, operation).inc();
  }

  /**
   * Record dependency graph size metrics
   */
  recordDependencyGraphSize(nodeCount: number, edgeCount: number): void {
    this.dependencyGraphSizeHistogram.labels('nodes').observe(nodeCount);
    this.dependencyGraphSizeHistogram.labels('edges').observe(edgeCount);
  }

  /**
   * Update average blocker depth metric
   */
  updateAvgBlockerDepth(depth: number): void {
    this.avgBlockerDepthGauge.set(depth);
  }

  /**
   * Get the metrics registry for exposing metrics
   */
  getRegistry(): Registry {
    return this.registry;
  }
}
