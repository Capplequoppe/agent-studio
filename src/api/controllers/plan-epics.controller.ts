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
import { EpicId } from '../../domain/planning/value-objects/epic-id.js';
import { PlanId } from '../../domain/planning/value-objects/plan-id.js';
import { isOk } from '../../domain/shared/result.js';
import { PLAN_ORCHESTRATOR_SERVICE } from '../../infrastructure/planning/planning.constants.js';
import {
  type CreateEpicRequestDto,
  EpicResponseDto,
  type UpdateEpicRequestDto,
} from '../dto/planning.dto.js';
import { PlanningMapper } from '../mappers/planning.mapper.js';

@ApiTags('plan-epics')
@Controller('plans/:planId/epics')
export class PlanEpicsController {
  constructor(
    @Inject(PLAN_ORCHESTRATOR_SERVICE)
    private readonly planOrchestratorService: PlanOrchestratorService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List all epics for a plan',
    description: 'Retrieve all epics belonging to a specific execution plan',
  })
  @ApiOkResponse({
    description: 'List of epics',
    type: [EpicResponseDto],
  })
  async findAll(@Param('planId') planId: string): Promise<EpicResponseDto[]> {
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

    // Get epics from the plan directly
    const epics = plan.epics;
    return epics.map(PlanningMapper.epicToResponseDto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get an epic by ID',
    description: 'Retrieve a specific epic by its unique identifier',
  })
  @ApiOkResponse({ description: 'The epic', type: EpicResponseDto })
  @ApiNotFoundResponse({ description: 'Epic not found' })
  async findById(
    @Param('planId') planId: string,
    @Param('id') id: string,
  ): Promise<EpicResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const epicIdResult = EpicId.create(id);
    if (!epicIdResult.ok) {
      throw new HttpException(
        epicIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const plan = await this.planOrchestratorService.getPlan(planIdResult.value);
    if (!plan) {
      throw new HttpException('Plan not found', HttpStatus.NOT_FOUND);
    }

    const epic = plan.getEpic(epicIdResult.value);
    if (!epic) {
      throw new HttpException('Epic not found', HttpStatus.NOT_FOUND);
    }

    return PlanningMapper.epicToResponseDto(epic);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new epic',
    description: 'Create a new epic within a specific execution plan',
  })
  @ApiCreatedResponse({
    description: 'Epic created successfully',
    type: EpicResponseDto,
  })
  async create(
    @Param('planId') planId: string,
    @Body() dto: CreateEpicRequestDto,
  ): Promise<EpicResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Generate epic ID for creation
    const epicId = EpicId.generate();
    const epicInput = {
      ...PlanningMapper.createEpicRequestToDomain(dto),
      id: epicId.value,
    };
    const result = await this.planOrchestratorService.addEpic(
      planIdResult.value,
      epicInput,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    // Return the new epic from the updated plan
    const updatedPlan = result.value;
    const newEpic = updatedPlan.getEpic(epicId);
    if (!newEpic) {
      throw new HttpException(
        'Epic not found after creation',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.epicToResponseDto(newEpic);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Update an epic',
    description: 'Update an existing epic within a specific execution plan',
  })
  @ApiOkResponse({
    description: 'Epic updated successfully',
    type: EpicResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Epic not found' })
  async update(
    @Param('planId') planId: string,
    @Param('id') id: string,
    @Body() dto: UpdateEpicRequestDto,
  ): Promise<EpicResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const epicIdResult = EpicId.create(id);
    if (!epicIdResult.ok) {
      throw new HttpException(
        epicIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const epicInput = PlanningMapper.updateEpicRequestToDomain(dto);
    const result = await this.planOrchestratorService.updateEpic(
      planIdResult.value,
      epicIdResult.value,
      epicInput,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    // Return the updated epic from the updated plan
    const updatedPlan = result.value;
    const updatedEpic = updatedPlan.getEpic(epicIdResult.value);
    if (!updatedEpic) {
      throw new HttpException(
        'Epic not found after update',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.epicToResponseDto(updatedEpic);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete an epic',
    description: 'Permanently delete an epic from an execution plan',
  })
  @ApiNoContentResponse({ description: 'Epic deleted successfully' })
  @ApiNotFoundResponse({ description: 'Epic not found' })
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

    const epicIdResult = EpicId.create(id);
    if (!epicIdResult.ok) {
      throw new HttpException(
        epicIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.removeEpic(
      planIdResult.value,
      epicIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.NOT_FOUND);
    }
  }

  @Post(':id/activate')
  @ApiOperation({
    summary: 'Activate an epic',
    description: 'Transition an epic from planned to active status',
  })
  @ApiOkResponse({
    description: 'Epic activated successfully',
    type: EpicResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Epic not found' })
  async activate(
    @Param('planId') planId: string,
    @Param('id') id: string,
  ): Promise<EpicResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const epicIdResult = EpicId.create(id);
    if (!epicIdResult.ok) {
      throw new HttpException(
        epicIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.activateEpic(
      planIdResult.value,
      epicIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const updatedPlan = result.value;
    const activatedEpic = updatedPlan.getEpic(epicIdResult.value);
    if (!activatedEpic) {
      throw new HttpException(
        'Epic not found after activation',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.epicToResponseDto(activatedEpic);
  }

  @Post(':id/complete')
  @ApiOperation({
    summary: 'Complete an epic',
    description: 'Mark an epic as completed',
  })
  @ApiOkResponse({
    description: 'Epic completed successfully',
    type: EpicResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Epic not found' })
  async complete(
    @Param('planId') planId: string,
    @Param('id') id: string,
  ): Promise<EpicResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const epicIdResult = EpicId.create(id);
    if (!epicIdResult.ok) {
      throw new HttpException(
        epicIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.completeEpic(
      planIdResult.value,
      epicIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const updatedPlan = result.value;
    const completedEpic = updatedPlan.getEpic(epicIdResult.value);
    if (!completedEpic) {
      throw new HttpException(
        'Epic not found after completion',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.epicToResponseDto(completedEpic);
  }

  @Post(':id/cancel')
  @ApiOperation({
    summary: 'Cancel an epic',
    description: 'Cancel an epic and mark it as cancelled',
  })
  @ApiOkResponse({
    description: 'Epic cancelled successfully',
    type: EpicResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Epic not found' })
  async cancel(
    @Param('planId') planId: string,
    @Param('id') id: string,
  ): Promise<EpicResponseDto> {
    const planIdResult = PlanId.create(planId);
    if (!planIdResult.ok) {
      throw new HttpException(
        planIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const epicIdResult = EpicId.create(id);
    if (!epicIdResult.ok) {
      throw new HttpException(
        epicIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const result = await this.planOrchestratorService.cancelEpic(
      planIdResult.value,
      epicIdResult.value,
    );
    if (!isOk(result)) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    const updatedPlan = result.value;
    const cancelledEpic = updatedPlan.getEpic(epicIdResult.value);
    if (!cancelledEpic) {
      throw new HttpException(
        'Epic not found after cancellation',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return PlanningMapper.epicToResponseDto(cancelledEpic);
  }
}
