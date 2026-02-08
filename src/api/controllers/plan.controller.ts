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
import { isOk } from '../../domain/shared/result.js';
import { PLAN_ORCHESTRATOR_SERVICE } from '../../infrastructure/planning/planning.constants.js';
import {
  type CreatePlanRequestDto,
  PlanResponseDto,
  type UpdatePlanRequestDto,
} from '../dto/planning.dto.js';
import { PlanningMapper } from '../mappers/planning.mapper.js';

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
}
