import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { PlanOrchestratorService } from '../../application/planning/plan-orchestrator.service.js';
import { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import { WorkItemId } from '../../domain/planning/value-objects/work-item-id.js';
import { isOk } from '../../domain/shared/result.js';
import { PLAN_ORCHESTRATOR_SERVICE } from '../../infrastructure/planning/planning.constants.js';
import {
  ActivityResponseDto,
  AggregatedUnblockedItemsResponseDto,
  BlockedStatusResponseDto,
  BlockersResponseDto,
  type CreatePlanRequestDto,
  DependencyGraphResponseDto,
  PlanResponseDto,
  UnblockedItemsResponseDto,
  type UpdatePlanRequestDto,
} from '../dto/planning.dto.js';
import { PlanningMapper } from '../mappers/planning.mapper.js';

const PRIORITY_SORT_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

const MAX_AGGREGATED_UNBLOCKED_ITEMS = 20;

@ApiTags('plans')
@Controller('plans')
export class PlanController {
  constructor(
    @Inject(PLAN_ORCHESTRATOR_SERVICE)
    private readonly planOrchestratorService: PlanOrchestratorService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List all plans',
    description: 'Retrieve all execution plans',
  })
  @ApiOkResponse({
    description: 'List of plans',
    type: [PlanResponseDto],
  })
  async findAll(): Promise<PlanResponseDto[]> {
    const plans = await this.planOrchestratorService.getAllPlans();
    return plans.map(PlanningMapper.planToResponseDto);
  }

  // ── Aggregated Cross-Plan Endpoints ───────────────────────────────
  // These static-path routes MUST be declared before the :id parameterized
  // route so NestJS does not interpret "unblocked-items" or "activity" as
  // a plan ID.

  @Get('unblocked-items')
  @ApiOperation({
    summary: 'Get unblocked work items across all plans',
    description:
      'Retrieve work items with no incomplete blockers from every plan, sorted by priority (critical first). Limited to 20 items.',
  })
  @ApiOkResponse({
    description: 'Aggregated list of unblocked work items with plan context',
    type: AggregatedUnblockedItemsResponseDto,
  })
  async getAllUnblockedItems(): Promise<AggregatedUnblockedItemsResponseDto> {
    const plans = await this.planOrchestratorService.getAllPlans();

    const allUnblocked: Array<{
      id: string;
      title: string;
      status: string;
      priority: string;
      planId: string;
      planName: string;
    }> = [];

    for (const plan of plans) {
      const unblockedWorkItems = plan.getUnblockedWorkItems();
      for (const workItem of unblockedWorkItems) {
        allUnblocked.push({
          id: workItem.id.value,
          title: workItem.title.value,
          status: workItem.status.value,
          priority: workItem.priority.value,
          planId: plan.id.value,
          planName: plan.title.value,
        });
      }
    }

    allUnblocked.sort((a, b) => {
      const aPriority = PRIORITY_SORT_ORDER[a.priority] ?? 4;
      const bPriority = PRIORITY_SORT_ORDER[b.priority] ?? 4;
      return aPriority - bPriority;
    });

    return {
      workItems: allUnblocked.slice(0, MAX_AGGREGATED_UNBLOCKED_ITEMS),
    };
  }

  @Get('activity')
  @ApiOperation({
    summary: 'Get recent activity events',
    description:
      'Retrieve the last 20 work item status change events across all plans, sorted by timestamp descending. Currently returns an empty array (full implementation requires event sourcing).',
  })
  @ApiOkResponse({
    description: 'List of recent activity events',
    type: ActivityResponseDto,
  })
  async getActivity(): Promise<ActivityResponseDto> {
    // TODO: Full implementation requires event sourcing or a dedicated
    // activity log table. For MVP, return an empty array. The frontend
    // gracefully handles the empty state with an "EmptyActivityState"
    // component.
    return { events: [] };
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a plan by ID',
    description: 'Retrieve a specific execution plan by its unique identifier',
  })
  @ApiOkResponse({ description: 'The plan', type: PlanResponseDto })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async findById(@Param('id') id: string): Promise<PlanResponseDto> {
    const planIdResult = PlanId.create(id);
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

    return PlanningMapper.planToResponseDto(plan);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new plan',
    description: 'Create a new execution plan with a title and description',
  })
  @ApiCreatedResponse({
    description: 'Plan created successfully',
    type: PlanResponseDto,
  })
  async create(@Body() dto: CreatePlanRequestDto): Promise<PlanResponseDto> {
    const planInput = PlanningMapper.createPlanRequestToDomain(dto);
    const result = await this.planOrchestratorService.createPlan(planInput);
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    return PlanningMapper.planToResponseDto(result.value);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Update a plan',
    description: 'Update an existing execution plan',
  })
  @ApiOkResponse({
    description: 'Plan updated successfully',
    type: PlanResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePlanRequestDto,
  ): Promise<PlanResponseDto> {
    const planIdResult = PlanId.create(id);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const planInput = PlanningMapper.updatePlanRequestToDomain(dto);
    const result = await this.planOrchestratorService.updatePlan(
      planIdResult.value,
      planInput,
    );

    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    return PlanningMapper.planToResponseDto(result.value);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a plan',
    description: 'Permanently delete an execution plan',
  })
  @ApiNoContentResponse({ description: 'Plan deleted successfully' })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async delete(@Param('id') id: string): Promise<void> {
    const planIdResult = PlanId.create(id);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.planOrchestratorService.deletePlan(planIdResult.value);
  }

  // ── Dependency Query Endpoints ─────────────────────────────────────

  @Get(':id/unblocked-items')
  @ApiOperation({
    summary: 'Get unblocked work items',
    description:
      'Retrieve all work items that have no incomplete blockers and can be worked on',
  })
  @ApiOkResponse({
    description: 'List of unblocked work items',
    type: UnblockedItemsResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async getUnblockedItems(
    @Param('id') id: string,
  ): Promise<UnblockedItemsResponseDto> {
    const planIdResult = PlanId.create(id);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.getUnblockedWorkItems(
      planIdResult.value,
    );

    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.NOT_FOUND);
    }

    return PlanningMapper.toUnblockedItemsResponseDto(result.value);
  }

  @Get(':id/dependency-graph')
  @ApiOperation({
    summary: 'Get dependency graph',
    description:
      'Retrieve the dependency graph showing all work items and their dependencies',
  })
  @ApiOkResponse({
    description: 'Dependency graph with nodes and edges',
    type: DependencyGraphResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan not found' })
  async getDependencyGraph(
    @Param('id') id: string,
  ): Promise<DependencyGraphResponseDto> {
    const planIdResult = PlanId.create(id);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.getDependencyGraph(
      planIdResult.value,
    );

    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.NOT_FOUND);
    }

    // Get plan to access work items for titles
    const plan = await this.planOrchestratorService.getPlan(planIdResult.value);
    if (!plan) {
      throw new HttpException('Plan not found', HttpStatus.NOT_FOUND);
    }

    return PlanningMapper.toDependencyGraphResponseDto(
      result.value,
      plan.workItems,
    );
  }

  @Get(':id/work-items/:workItemId/blocked')
  @ApiOperation({
    summary: 'Check if work item is blocked',
    description:
      'Check whether a work item is blocked by incomplete dependencies',
  })
  @ApiOkResponse({
    description: 'Blocked status with blocker count',
    type: BlockedStatusResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan or work item not found' })
  async isWorkItemBlocked(
    @Param('id') id: string,
    @Param('workItemId') workItemId: string,
  ): Promise<BlockedStatusResponseDto> {
    const planIdResult = PlanId.create(id);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemIdResult = WorkItemId.create(workItemId);
    if (!workItemIdResult.ok) {
      throw new HttpException(
        workItemIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const isBlockedResult =
      await this.planOrchestratorService.isWorkItemBlocked(
        planIdResult.value,
        workItemIdResult.value,
      );

    if (!isOk(isBlockedResult)) {
      throw new HttpException(
        isBlockedResult.error.message,
        HttpStatus.NOT_FOUND,
      );
    }

    // Get blockers to calculate count
    const blockersResult =
      await this.planOrchestratorService.getTransitiveBlockers(
        planIdResult.value,
        workItemIdResult.value,
      );

    if (!isOk(blockersResult)) {
      throw new HttpException(
        blockersResult.error.message,
        HttpStatus.NOT_FOUND,
      );
    }

    return PlanningMapper.toBlockedStatusResponseDto(
      isBlockedResult.value,
      blockersResult.value,
    );
  }

  @Get(':id/work-items/:workItemId/blockers')
  @ApiOperation({
    summary: 'Get work item blockers',
    description: 'Retrieve all work items blocking this work item (transitive)',
  })
  @ApiOkResponse({
    description: 'List of blocker work items',
    type: BlockersResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan or work item not found' })
  async getWorkItemBlockers(
    @Param('id') id: string,
    @Param('workItemId') workItemId: string,
  ): Promise<BlockersResponseDto> {
    const planIdResult = PlanId.create(id);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemIdResult = WorkItemId.create(workItemId);
    if (!workItemIdResult.ok) {
      throw new HttpException(
        workItemIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.getTransitiveBlockers(
      planIdResult.value,
      workItemIdResult.value,
    );

    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.NOT_FOUND);
    }

    return PlanningMapper.toBlockersResponseDto(result.value);
  }
}
