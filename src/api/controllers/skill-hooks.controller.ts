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
import { createSkill } from '../../domain/skill/skill.factory.js';
import type { SkillRepository } from '../../domain/skill/skill.repository.js';
import { SkillId } from '../../domain/skill/value-objects/skill-id.js';
import { SKILL_REPOSITORY } from '../../infrastructure/persistence/persistence.constants.js';
import { type HookRequestDto, HookResponseDto } from '../dto/hook.dto.js';
import {
  hookRequestDtoToDomain,
  hookToResponseDto,
} from '../mappers/hook.mapper.js';

@ApiTags('hooks')
@Controller('skills/:skillId/hooks')
export class SkillHooksController {
  constructor(
    @Inject(SKILL_REPOSITORY)
    private readonly skillRepository: SkillRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all hooks for a skill' })
  @ApiOkResponse({ description: 'List of hooks', type: [HookResponseDto] })
  @ApiNotFoundResponse({ description: 'Skill not found' })
  async findAll(@Param('skillId') skillId: string): Promise<HookResponseDto[]> {
    const skill = await this.getSkillOrThrow(skillId);
    return skill.hooks.map(hookToResponseDto);
  }

  @Get(':hookId')
  @ApiOperation({ summary: 'Get a hook by ID' })
  @ApiOkResponse({ description: 'The hook', type: HookResponseDto })
  @ApiNotFoundResponse({ description: 'Skill or hook not found' })
  async findById(
    @Param('skillId') skillId: string,
    @Param('hookId') hookId: string,
  ): Promise<HookResponseDto> {
    const skill = await this.getSkillOrThrow(skillId);
    const hook = this.findHookOrThrow(skill.hooks, hookId);
    return hookToResponseDto(hook);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new hook for a skill' })
  @ApiCreatedResponse({ description: 'Hook created', type: HookResponseDto })
  @ApiNotFoundResponse({ description: 'Skill not found' })
  async create(
    @Param('skillId') skillId: string,
    @Body() dto: HookRequestDto,
  ): Promise<HookResponseDto> {
    const skill = await this.getSkillOrThrow(skillId);

    const hookResult = hookRequestDtoToDomain(dto);
    if (!hookResult.ok) {
      throw new HttpException(hookResult.error.message, HttpStatus.BAD_REQUEST);
    }

    // Check for duplicate location
    if (skill.hasHookAt(hookResult.value.location.value)) {
      throw new HttpException(
        `Hook already exists at location: ${hookResult.value.location.value}`,
        HttpStatus.CONFLICT,
      );
    }

    const newHooks = [...skill.hooks, hookResult.value];
    const updatedSkill = await this.updateSkillHooks(skill, newHooks);

    const addedHook = updatedSkill.hooks.find((h) =>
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
  @ApiNotFoundResponse({ description: 'Skill or hook not found' })
  async update(
    @Param('skillId') skillId: string,
    @Param('hookId') hookId: string,
    @Body() dto: HookRequestDto,
  ): Promise<HookResponseDto> {
    const skill = await this.getSkillOrThrow(skillId);
    const existingHook = this.findHookOrThrow(skill.hooks, hookId);

    // Create the updated hook with the same ID
    const hookResult = hookRequestDtoToDomain({ ...dto, id: hookId });
    if (!hookResult.ok) {
      throw new HttpException(hookResult.error.message, HttpStatus.BAD_REQUEST);
    }

    // Check for duplicate location (excluding the current hook)
    const otherHooks = skill.hooks.filter((h) => !h.id.equals(existingHook.id));
    const duplicateLocation = otherHooks.some((h) =>
      h.location.equals(hookResult.value.location),
    );
    if (duplicateLocation) {
      throw new HttpException(
        `Hook already exists at location: ${hookResult.value.location.value}`,
        HttpStatus.CONFLICT,
      );
    }

    const newHooks = skill.hooks.map((h) =>
      h.id.equals(existingHook.id) ? hookResult.value : h,
    );

    const updatedSkill = await this.updateSkillHooks(skill, newHooks);
    const updatedHook = updatedSkill.hooks.find((h) => h.id.value === hookId);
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
  @ApiNotFoundResponse({ description: 'Skill or hook not found' })
  async delete(
    @Param('skillId') skillId: string,
    @Param('hookId') hookId: string,
  ): Promise<void> {
    const skill = await this.getSkillOrThrow(skillId);
    const existingHook = this.findHookOrThrow(skill.hooks, hookId);

    const newHooks = skill.hooks.filter((h) => !h.id.equals(existingHook.id));
    await this.updateSkillHooks(skill, newHooks);
  }

  private async getSkillOrThrow(skillId: string) {
    const skillIdResult = SkillId.create(skillId);
    if (!skillIdResult.ok) {
      throw new HttpException(
        skillIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const skill = await this.skillRepository.findById(skillIdResult.value);
    if (!skill) {
      throw new HttpException('Skill not found', HttpStatus.NOT_FOUND);
    }

    return skill;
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

  private async updateSkillHooks(
    skill: Awaited<ReturnType<typeof this.getSkillOrThrow>>,
    newHooks: Hook[],
  ) {
    const input: Parameters<typeof createSkill>[0] = {
      id: skill.id.value,
      name: skill.name.value,
      description: skill.description.value,
      content: skill.content.value,
      disableModelInvocation: skill.disableModelInvocation,
      userInvocable: skill.userInvocable,
      hooks: newHooks,
    };

    if (skill.context) {
      input.context = skill.context.value;
    }
    if (skill.allowedTools?.tools) {
      input.allowedTools = [...skill.allowedTools.tools];
    }
    if (skill.model) {
      input.model = skill.model;
    }
    if (skill.agentRef) {
      input.agentRef = skill.agentRef;
    }

    const skillResult = createSkill(input);

    if (!skillResult.ok) {
      throw new HttpException(
        skillResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    await this.skillRepository.save(skillResult.value);
    return skillResult.value;
  }
}
