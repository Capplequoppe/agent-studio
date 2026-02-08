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
  Query,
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
import { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import { WorkItemId } from '../../domain/planning/value-objects/work-item-id.js';
import { isOk } from '../../domain/shared/result.js';
import { PLAN_ORCHESTRATOR_SERVICE } from '../../infrastructure/planning/planning.constants.js';
import {
  type CreateDependencyRequestDto,
  type CreateWorkItemRequestDto,
  DependencyResponseDto,
  type UpdateWorkItemRequestDto,
  WorkItemResponseDto,
} from '../dto/planning.dto.js';
import { PlanningMapper } from '../mappers/planning.mapper.js';

@ApiTags('plan-work-items')
@Controller('plans/:planId/work-items')
export class PlanWorkItemsController {
  constructor(
    @Inject(PLAN_ORCHESTRATOR_SERVICE)
    private readonly planOrchestratorService: PlanOrchestratorService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List all work items for a plan',
    description:
      'Retrieve all work items belonging to a specific execution plan. Optionally filter by epic ID.',
  })
  @ApiOkResponse({
    description: 'List of work items',
    type: [WorkItemResponseDto],
  })
  async findAll(
    @Param('planId') planId: string,
    @Query('epicId') epicId?: string,
  ): Promise<WorkItemResponseDto[]> {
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

    // Get work items from the plan directly
    let workItems = plan.workItems;

    // Filter by epic if requested
    if (epicId) {
      workItems = workItems.filter(
        (workItem) => workItem.epicRef.value === epicId,
      );
    }

    return workItems.map(PlanningMapper.workItemToResponseDto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a work item by ID',
    description: 'Retrieve a specific work item by its unique identifier',
  })
  @ApiOkResponse({ description: 'The work item', type: WorkItemResponseDto })
  @ApiNotFoundResponse({ description: 'Work item not found' })
  async findById(
    @Param('planId') planId: string,
    @Param('id') id: string,
  ): Promise<WorkItemResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemIdResult = WorkItemId.create(id);
    if (!workItemIdResult.ok) {
      throw new HttpException(
        workItemIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const plan = await this.planOrchestratorService.getPlan(planIdResult.value);
    if (!plan) {
      throw new HttpException('Plan not found', HttpStatus.NOT_FOUND);
    }

    const workItem = plan.getWorkItem(workItemIdResult.value);
    if (!workItem) {
      throw new HttpException('Work item not found', HttpStatus.NOT_FOUND);
    }

    return PlanningMapper.workItemToResponseDto(workItem);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new work item',
    description: 'Create a new work item within a specific execution plan',
  })
  @ApiCreatedResponse({
    description: 'Work item created successfully',
    type: WorkItemResponseDto,
  })
  async create(
    @Param('planId') planId: string,
    @Body() dto: CreateWorkItemRequestDto,
  ): Promise<WorkItemResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Generate work item ID for creation
    const workItemId = WorkItemId.generate();
    const workItemInput = {
      ...PlanningMapper.createWorkItemRequestToDomain(dto),
      id: workItemId.value,
    };
    const result = await this.planOrchestratorService.addWorkItem(
      planIdResult.value,
      workItemInput,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    // Return the new work item from the updated plan
    const updatedPlan = result.value;
    const newWorkItem = updatedPlan.getWorkItem(workItemId);
    if (!newWorkItem) {
      throw new HttpException(
        'Work item not found after creation',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.workItemToResponseDto(newWorkItem);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Update a work item',
    description:
      'Update an existing work item within a specific execution plan',
  })
  @ApiOkResponse({
    description: 'Work item updated successfully',
    type: WorkItemResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Work item not found' })
  async update(
    @Param('planId') planId: string,
    @Param('id') id: string,
    @Body() dto: UpdateWorkItemRequestDto,
  ): Promise<WorkItemResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemIdResult = WorkItemId.create(id);
    if (!workItemIdResult.ok) {
      throw new HttpException(
        workItemIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemInput = PlanningMapper.updateWorkItemRequestToDomain(dto);
    const result = await this.planOrchestratorService.updateWorkItem(
      planIdResult.value,
      workItemIdResult.value,
      workItemInput,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    // Return the updated work item from the updated plan
    const updatedPlan = result.value;
    const updatedWorkItem = updatedPlan.getWorkItem(workItemIdResult.value);
    if (!updatedWorkItem) {
      throw new HttpException(
        'Work item not found after update',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.workItemToResponseDto(updatedWorkItem);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a work item',
    description: 'Permanently delete a work item from an execution plan',
  })
  @ApiNoContentResponse({ description: 'Work item deleted successfully' })
  @ApiNotFoundResponse({ description: 'Work item not found' })
  async delete(
    @Param('planId') planId: string,
    @Param('id') id: string,
  ): Promise<void> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemIdResult = WorkItemId.create(id);
    if (!workItemIdResult.ok) {
      throw new HttpException(
        workItemIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.removeWorkItem(
      planIdResult.value,
      workItemIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.NOT_FOUND);
    }
  }

  @Post(':id/ready')
  @ApiOperation({
    summary: 'Mark work item as ready',
    description: 'Transition a work item from pending to ready status',
  })
  @ApiOkResponse({
    description: 'Work item marked as ready',
    type: WorkItemResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Work item not found' })
  async ready(
    @Param('planId') planId: string,
    @Param('id') id: string,
  ): Promise<WorkItemResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemIdResult = WorkItemId.create(id);
    if (!workItemIdResult.ok) {
      throw new HttpException(
        workItemIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.markWorkItemReady(
      planIdResult.value,
      workItemIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const updatedPlan = result.value;
    const readyWorkItem = updatedPlan.getWorkItem(workItemIdResult.value);
    if (!readyWorkItem) {
      throw new HttpException(
        'Work item not found after marking ready',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.workItemToResponseDto(readyWorkItem);
  }

  @Post(':id/start')
  @ApiOperation({
    summary: 'Start work item',
    description: 'Start a work item with the given identity',
  })
  @ApiOkResponse({
    description: 'Work item started successfully',
    type: WorkItemResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Work item not found' })
  async start(
    @Param('planId') planId: string,
    @Param('id') id: string,
    @Body() body: { identityId: string },
  ): Promise<WorkItemResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemIdResult = WorkItemId.create(id);
    if (!workItemIdResult.ok) {
      throw new HttpException(
        workItemIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const identityIdResult = IdentityId.create(body.identityId);
    if (!identityIdResult.ok) {
      throw new HttpException(
        identityIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.startWorkItem(
      planIdResult.value,
      workItemIdResult.value,
      identityIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const updatedPlan = result.value;
    const startedWorkItem = updatedPlan.getWorkItem(workItemIdResult.value);
    if (!startedWorkItem) {
      throw new HttpException(
        'Work item not found after starting',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.workItemToResponseDto(startedWorkItem);
  }

  @Post(':id/cancel')
  @ApiOperation({
    summary: 'Cancel work item',
    description: 'Cancel a work item and mark it as cancelled',
  })
  @ApiOkResponse({
    description: 'Work item cancelled successfully',
    type: WorkItemResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Work item not found' })
  async cancel(
    @Param('planId') planId: string,
    @Param('id') id: string,
  ): Promise<WorkItemResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const workItemIdResult = WorkItemId.create(id);
    if (!workItemIdResult.ok) {
      throw new HttpException(
        workItemIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.cancelWorkItem(
      planIdResult.value,
      workItemIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const updatedPlan = result.value;
    const cancelledWorkItem = updatedPlan.getWorkItem(workItemIdResult.value);
    if (!cancelledWorkItem) {
      throw new HttpException(
        'Work item not found after cancellation',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.workItemToResponseDto(cancelledWorkItem);
  }
}

@ApiTags('plan-dependencies')
@Controller('plans/:planId/dependencies')
export class PlanDependenciesController {
  constructor(
    @Inject(PLAN_ORCHESTRATOR_SERVICE)
    private readonly planOrchestratorService: PlanOrchestratorService,
  ) {}

  @Post()
  @ApiOperation({
    summary: 'Add a dependency between work items',
    description:
      'Create a dependency relationship where one work item depends on another',
  })
  @ApiCreatedResponse({
    description: 'Dependency created successfully',
    type: DependencyResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Plan or work item not found' })
  async create(
    @Param('planId') planId: string,
    @Body() dto: CreateDependencyRequestDto,
  ): Promise<DependencyResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const fromIdResult = WorkItemId.create(dto.fromId);
    if (!fromIdResult.ok) {
      throw new HttpException(
        fromIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const toIdResult = WorkItemId.create(dto.toId);
    if (!toIdResult.ok) {
      throw new HttpException(toIdResult.error.message, HttpStatus.BAD_REQUEST);
    }

    const result = await this.planOrchestratorService.addDependency(
      planIdResult.value,
      fromIdResult.value,
      toIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    // Get the dependency from the updated plan
    const updatedPlan = result.value;
    const dependency = updatedPlan.dependencies.find(
      (d) => d.fromId === dto.fromId && d.toId === dto.toId,
    );

    if (!dependency) {
      throw new HttpException(
        'Dependency not found after creation',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.dependencyToResponseDto(dependency);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remove a dependency between work items',
    description:
      'Remove an existing dependency relationship between work items',
  })
  @ApiNoContentResponse({ description: 'Dependency removed successfully' })
  @ApiNotFoundResponse({ description: 'Dependency not found' })
  async remove(
    @Param('planId') planId: string,
    @Body() dto: CreateDependencyRequestDto,
  ): Promise<void> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const fromIdResult = WorkItemId.create(dto.fromId);
    if (!fromIdResult.ok) {
      throw new HttpException(
        fromIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const toIdResult = WorkItemId.create(dto.toId);
    if (!toIdResult.ok) {
      throw new HttpException(toIdResult.error.message, HttpStatus.BAD_REQUEST);
    }

    const result = await this.planOrchestratorService.removeDependency(
      planIdResult.value,
      fromIdResult.value,
      toIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.NOT_FOUND);
    }
  }
}
