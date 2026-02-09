import { Controller, Get, Header } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
// biome-ignore lint/style/useImportType: NestJS DI requires the actual class
import { DependencyMetricsService } from '../../infrastructure/planning/observability/metrics.service.js';

/**
 * Metrics endpoint for Prometheus scraping
 */
@ApiTags('Observability')
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: DependencyMetricsService) {}

  /**
   * Prometheus metrics endpoint
   */
  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  @ApiOperation({
    summary: 'Prometheus metrics endpoint',
    description:
      'Exposes application metrics in Prometheus format for scraping',
  })
  @ApiResponse({
    status: 200,
    description: 'Metrics in Prometheus exposition format',
  })
  async getMetrics(): Promise<string> {
    return this.metricsService.getRegistry().metrics();
  }
}
