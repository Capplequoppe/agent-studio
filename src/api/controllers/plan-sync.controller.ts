import {
  Body,
  Controller,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { PlanOrchestratorService } from '../../application/planning/plan-orchestrator.service.js';
import type { SyncConflict } from '../../application/planning/plan-sync.service.js';
import { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import { PLAN_ORCHESTRATOR_SERVICE } from '../../infrastructure/planning/planning.constants.js';
import {
  type PlanSyncRequestDto,
  PlanSyncResponseDto,
} from '../dto/planning.dto.js';

@ApiTags('plan-sync')
@Controller('plans/:planId/sync')
export class PlanSyncController {
  constructor(
    @Inject(PLAN_ORCHESTRATOR_SERVICE)
    private readonly planOrchestratorService: PlanOrchestratorService,
    // TODO: Inject PlanSyncService when implementing real sync functionality
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Sync a plan with remote provider',
    description:
      'Synchronize an execution plan with a remote provider (pull or publish)',
  })
  @ApiOkResponse({
    description: 'Sync result',
    type: PlanSyncResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async sync(
    @Param('planId') planId: string,
    @Body() dto: PlanSyncRequestDto,
  ): Promise<PlanSyncResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    // First verify the plan exists
    const plan = await this.planOrchestratorService.getPlan(planIdResult.value);
    if (!plan) {
      throw new HttpException('Plan not found', HttpStatus.NOT_FOUND);
    }

    // For this implementation, we'll use a mock approach since we don't have
    // actual providers configured. In a real scenario, this would call the
    // sync service with proper parameters.
    const result: {
      success: boolean;
      published: number;
      pulled: number;
      conflicts: SyncConflict[];
    } = {
      success: true,
      published: 0,
      pulled: 0,
      conflicts: [],
    };

    if (dto.action === 'pull') {
      // We would normally call planSyncService.pullFromRemote(planIdResult.value, provider, projectId)
      // Stub for now
    } else if (dto.action === 'publish') {
      // We would normally call planSyncService.publishToRemote(planIdResult.value, provider, projectId)
      // Stub for now
    } else {
      throw new HttpException(
        'Invalid sync action. Must be "pull" or "publish"',
        HttpStatus.BAD_REQUEST,
      );
    }

    return {
      result: result.success ? 'success' : 'conflict',
      conflicts: result.conflicts.map((conflict) => ({
        workItemId: conflict.entityId,
        localVersion:
          ((conflict.localVersion as Record<string, unknown>)
            .version as number) || 0,
        remoteVersion:
          ((conflict.remoteVersion as Record<string, unknown>)
            .version as number) || 0,
      })),
    };
  }
}
