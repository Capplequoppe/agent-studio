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
import type { Hook } from '../../domain/hook/hook.entity.js';
import { HookId } from '../../domain/hook/value-objects/hook-id.js';
import { createSubAgent } from '../../domain/subagent/subagent.factory.js';
import type { SubAgentRepository } from '../../domain/subagent/subagent.repository.js';
import { SubAgentId } from '../../domain/subagent/value-objects/subagent-id.js';
import { SUBAGENT_REPOSITORY } from '../../infrastructure/persistence/persistence.constants.js';
import { type HookRequestDto, HookResponseDto } from '../dto/hook.dto.js';
import {
  hookRequestDtoToDomain,
  hookToResponseDto,
} from '../mappers/hook.mapper.js';

@ApiTags('hooks')
@Controller('subagents/:subagentId/hooks')
export class SubAgentHooksController {
  constructor(
    @Inject(SUBAGENT_REPOSITORY)
    private readonly subAgentRepository: SubAgentRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all hooks for a subagent' })
  @ApiOkResponse({ description: 'List of hooks', type: [HookResponseDto] })
  @ApiNotFoundResponse({ description: 'SubAgent not found' })
  async findAll(
    @Param('subagentId') subagentId: string,
  ): Promise<HookResponseDto[]> {
    const subAgent = await this.getSubAgentOrThrow(subagentId);
    return subAgent.hooks.map(hookToResponseDto);
  }

  @Get(':hookId')
  @ApiOperation({ summary: 'Get a hook by ID' })
  @ApiOkResponse({ description: 'The hook', type: HookResponseDto })
  @ApiNotFoundResponse({ description: 'SubAgent or hook not found' })
  async findById(
    @Param('subagentId') subagentId: string,
    @Param('hookId') hookId: string,
  ): Promise<HookResponseDto> {
    const subAgent = await this.getSubAgentOrThrow(subagentId);
    const hook = this.findHookOrThrow(subAgent.hooks, hookId);
    return hookToResponseDto(hook);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new hook for a subagent' })
  @ApiCreatedResponse({ description: 'Hook created', type: HookResponseDto })
  @ApiNotFoundResponse({ description: 'SubAgent not found' })
  async create(
    @Param('subagentId') subagentId: string,
    @Body() dto: HookRequestDto,
  ): Promise<HookResponseDto> {
    const subAgent = await this.getSubAgentOrThrow(subagentId);

    const hookResult = hookRequestDtoToDomain(dto);
    if (!hookResult.ok) {
      throw new HttpException(hookResult.error.message, HttpStatus.BAD_REQUEST);
    }

    // Check for duplicate location
    if (subAgent.hasHookAt(hookResult.value.location.value)) {
      throw new HttpException(
        `Hook already exists at location: ${hookResult.value.location.value}`,
        HttpStatus.CONFLICT,
      );
    }

    const newHooks = [...subAgent.hooks, hookResult.value];
    const updatedSubAgent = await this.updateSubAgentHooks(subAgent, newHooks);

    const addedHook = updatedSubAgent.hooks.find((h) =>
      h.id.equals(hookResult.value.id),
    );
    if (!addedHook) {
      throw new HttpException(
        'Failed to add hook',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return hookToResponseDto(addedHook);
  }

  @Put(':hookId')
  @ApiOperation({ summary: 'Update a hook' })
  @ApiOkResponse({ description: 'Hook updated', type: HookResponseDto })
  @ApiNotFoundResponse({ description: 'SubAgent or hook not found' })
  async update(
    @Param('subagentId') subagentId: string,
    @Param('hookId') hookId: string,
    @Body() dto: HookRequestDto,
  ): Promise<HookResponseDto> {
    const subAgent = await this.getSubAgentOrThrow(subagentId);
    const existingHook = this.findHookOrThrow(subAgent.hooks, hookId);

    // Create the updated hook with the same ID
    const hookResult = hookRequestDtoToDomain({ ...dto, id: hookId });
    if (!hookResult.ok) {
      throw new HttpException(hookResult.error.message, HttpStatus.BAD_REQUEST);
    }

    // Check for duplicate location (excluding the current hook)
    const otherHooks = subAgent.hooks.filter(
      (h) => !h.id.equals(existingHook.id),
    );
    const duplicateLocation = otherHooks.some((h) =>
      h.location.equals(hookResult.value.location),
    );
    if (duplicateLocation) {
      throw new HttpException(
        `Hook already exists at location: ${hookResult.value.location.value}`,
        HttpStatus.CONFLICT,
      );
    }

    const newHooks = subAgent.hooks.map((h) =>
      h.id.equals(existingHook.id) ? hookResult.value : h,
    );

    const updatedSubAgent = await this.updateSubAgentHooks(subAgent, newHooks);
    const updatedHook = updatedSubAgent.hooks.find(
      (h) => h.id.value === hookId,
    );
    if (!updatedHook) {
      throw new HttpException(
        'Failed to update hook',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    return hookToResponseDto(updatedHook);
  }

  @Delete(':hookId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a hook' })
  @ApiNoContentResponse({ description: 'Hook deleted' })
  @ApiNotFoundResponse({ description: 'SubAgent or hook not found' })
  async delete(
    @Param('subagentId') subagentId: string,
    @Param('hookId') hookId: string,
  ): Promise<void> {
    const subAgent = await this.getSubAgentOrThrow(subagentId);
    const existingHook = this.findHookOrThrow(subAgent.hooks, hookId);

    const newHooks = subAgent.hooks.filter(
      (h) => !h.id.equals(existingHook.id),
    );
    await this.updateSubAgentHooks(subAgent, newHooks);
  }

  private async getSubAgentOrThrow(subagentId: string) {
    const subAgentIdResult = SubAgentId.create(subagentId);
    if (!subAgentIdResult.ok) {
      throw new HttpException(
        subAgentIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const subAgent = await this.subAgentRepository.findById(
      subAgentIdResult.value,
    );
    if (!subAgent) {
      throw new HttpException('SubAgent not found', HttpStatus.NOT_FOUND);
    }

    return subAgent;
  }

  private findHookOrThrow(hooks: readonly Hook[], hookId: string): Hook {
    const hookIdResult = HookId.create(hookId);
    if (!hookIdResult.ok) {
      throw new HttpException(
        hookIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const hook = hooks.find((h) => h.id.equals(hookIdResult.value));
    if (!hook) {
      throw new HttpException('Hook not found', HttpStatus.NOT_FOUND);
    }

    return hook;
  }

  private async updateSubAgentHooks(
    subAgent: Awaited<ReturnType<typeof this.getSubAgentOrThrow>>,
    newHooks: Hook[],
  ) {
    const input: Parameters<typeof createSubAgent>[0] = {
      id: subAgent.id.value,
      name: subAgent.name.value,
      description: subAgent.description.value,
      content: subAgent.content.value,
      hooks: newHooks,
    };

    if (subAgent.allowedTools?.tools) {
      input.allowedTools = [...subAgent.allowedTools.tools];
    }
    if (subAgent.disallowedTools?.tools) {
      input.disallowedTools = [...subAgent.disallowedTools.tools];
    }
    if (subAgent.model) {
      input.model = subAgent.model;
    }
    if (subAgent.permissionMode) {
      input.permissionMode = subAgent.permissionMode;
    }
    if (subAgent.skillRefs.length > 0) {
      input.skillRefs = [...subAgent.skillRefs];
    }

    const subAgentResult = createSubAgent(input);

    if (!subAgentResult.ok) {
      throw new HttpException(
        subAgentResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.subAgentRepository.save(subAgentResult.value);
    return subAgentResult.value;
  }
}
