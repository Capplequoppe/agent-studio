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
import type { LocalPlanStorage } from '../../application/planning/local-plan-storage.js';
import type { PlanOrchestratorService } from '../../application/planning/plan-orchestrator.service.js';
import type { PlanSyncService } from '../../application/planning/plan-sync.service.js';
import { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import type { RemoteProviderType } from '../../domain/planning/value-objects/remote-ref.js';
import { isOk } from '../../domain/shared/result.js';
import { validateBasePath } from '../../infrastructure/planning/local/markdown-plan-storage.js';
import {
  LOCAL_PLAN_STORAGE,
  PLAN_ORCHESTRATOR_SERVICE,
  PLAN_SYNC_SERVICE,
} from '../../infrastructure/planning/planning.constants.js';
import {
  type ExportPlanRequestDto,
  type ImportPlanRequestDto,
  PlanResponseDto,
  type PlanSyncRequestDto,
  PlanSyncResponseDto,
  type ResolveConflictRequestDto,
} from '../dto/planning.dto.js';
import { PlanningMapper } from '../mappers/planning.mapper.js';

@ApiTags('plan-sync')
@Controller('plans/:planId/sync')
export class PlanSyncController {
  constructor(
    @Inject(PLAN_ORCHESTRATOR_SERVICE)
    private readonly planOrchestratorService: PlanOrchestratorService,
    @Inject(PLAN_SYNC_SERVICE)
    private readonly planSyncService: PlanSyncService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Sync a plan with remote provider',
    description:
      'Synchronize an execution plan with a remote provider (bidirectional sync)',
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

    // Verify the plan exists
    const plan = await this.planOrchestratorService.getPlan(planIdResult.value);
    if (!plan) {
      throw new HttpException('Plan not found', HttpStatus.NOT_FOUND);
    }

    // Execute sync based on action
    const provider = dto.provider as RemoteProviderType;
    const result =
      dto.action === 'pull'
        ? await this.planSyncService.pullFromRemote(
            planIdResult.value,
            provider,
            dto.projectId,
          )
        : dto.action === 'publish'
          ? await this.planSyncService.publishToRemote(
              planIdResult.value,
              provider,
              dto.projectId,
            )
          : (() => {
              throw new HttpException(
                'Invalid sync action. Must be "pull" or "publish"',
                HttpStatus.BAD_REQUEST,
              );
            })();

    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const syncResult = result.value;

    return {
      result: syncResult.success ? 'success' : 'conflict',
      conflicts: syncResult.conflicts.map((conflict) => ({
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

  @Post('publish')
  @ApiOperation({
    summary: 'Publish plan to remote provider',
    description: 'Push local plan changes to remote provider (one-way sync)',
  })
  @ApiOkResponse({
    description: 'Publish result',
    type: PlanSyncResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async publish(
    @Param('planId') planId: string,
    @Body() dto: Omit<PlanSyncRequestDto, 'action'>,
  ): Promise<PlanSyncResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const plan = await this.planOrchestratorService.getPlan(planIdResult.value);
    if (!plan) {
      throw new HttpException('Plan not found', HttpStatus.NOT_FOUND);
    }

    const provider = dto.provider as RemoteProviderType;
    const result = await this.planSyncService.publishToRemote(
      planIdResult.value,
      provider,
      dto.projectId,
    );

    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const syncResult = result.value;

    return {
      result: syncResult.success ? 'success' : 'conflict',
      conflicts: syncResult.conflicts.map((conflict) => ({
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

  @Post('pull')
  @ApiOperation({
    summary: 'Pull plan from remote provider',
    description: 'Pull remote plan changes to local (one-way sync)',
  })
  @ApiOkResponse({
    description: 'Pull result',
    type: PlanSyncResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async pull(
    @Param('planId') planId: string,
    @Body() dto: Omit<PlanSyncRequestDto, 'action'>,
  ): Promise<PlanSyncResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const plan = await this.planOrchestratorService.getPlan(planIdResult.value);
    if (!plan) {
      throw new HttpException('Plan not found', HttpStatus.NOT_FOUND);
    }

    const provider = dto.provider as RemoteProviderType;
    const result = await this.planSyncService.pullFromRemote(
      planIdResult.value,
      provider,
      dto.projectId,
    );

    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const syncResult = result.value;

    return {
      result: syncResult.success ? 'success' : 'conflict',
      conflicts: syncResult.conflicts.map((conflict) => ({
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

  @Post('resolve')
  @ApiOperation({
    summary: 'Resolve sync conflict',
    description: 'Resolve a sync conflict by choosing local or remote version',
  })
  @ApiOkResponse({
    description: 'Conflict resolved',
    type: PlanResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan or entity not found' })
  async resolveConflict(
    @Param('planId') planId: string,
    @Body() dto: ResolveConflictRequestDto,
  ): Promise<PlanResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planSyncService.resolveConflict(
      planIdResult.value,
      dto.entityId,
      dto.resolution,
    );

    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    return PlanningMapper.planToResponseDto(result.value);
  }
}

@ApiTags('plan-export-import')
@Controller('plans/:planId')
export class PlanExportImportController {
  constructor(
    @Inject(PLAN_ORCHESTRATOR_SERVICE)
    private readonly planOrchestratorService: PlanOrchestratorService,
    @Inject(LOCAL_PLAN_STORAGE)
    private readonly localPlanStorage: LocalPlanStorage,
  ) {}

  @Post('export')
  @ApiOperation({
    summary: 'Export plan to markdown',
    description: 'Export a plan to local markdown files at the specified path',
  })
  @ApiOkResponse({
    description: 'Plan exported successfully',
    type: PlanResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async export(
    @Param('planId') planId: string,
    @Body() dto: ExportPlanRequestDto,
  ): Promise<PlanResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Validate path to prevent path traversal
    const pathValidation = validateBasePath(dto.basePath);
    if (!pathValidation.ok) {
      throw new HttpException(
        `Invalid path: ${pathValidation.error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const plan = await this.planOrchestratorService.getPlan(planIdResult.value);
    if (!plan) {
      throw new HttpException('Plan not found', HttpStatus.NOT_FOUND);
    }

    try {
      await this.localPlanStorage.save(plan, dto.basePath);
    } catch (error) {
      throw new HttpException(
        `Export failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.planToResponseDto(plan);
  }

  @Post('import')
  @ApiOperation({
    summary: 'Import plan from markdown',
    description:
      'Import a plan from local markdown files at the specified path',
  })
  @ApiOkResponse({
    description: 'Plan imported successfully',
    type: PlanResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan files not found' })
  async import(
    @Param('planId') planId: string,
    @Body() dto: ImportPlanRequestDto,
  ): Promise<PlanResponseDto> {
    // Validate path to prevent path traversal
    const pathValidation = validateBasePath(dto.basePath);
    if (!pathValidation.ok) {
      throw new HttpException(
        `Invalid path: ${pathValidation.error.message}`,
        HttpStatus.BAD_REQUEST,
      );
    }

    const loadResult = await this.localPlanStorage.load(dto.basePath);
    if (!isOk(loadResult)) {
      throw new HttpException(
        `Import failed: ${loadResult.error.message}`,
        HttpStatus.NOT_FOUND,
      );
    }

    const plan = loadResult.value;

    // Override plan ID with the one from URL
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Save the imported plan with the specified ID
    const saveResult = await this.planOrchestratorService.createPlan({
      title: plan.title.value,
      description: plan.description,
    });

    if (!isOk(saveResult)) {
      throw new HttpException(saveResult.error.message, HttpStatus.BAD_REQUEST);
    }

    return PlanningMapper.planToResponseDto(saveResult.value);
  }
}
