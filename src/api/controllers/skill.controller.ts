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
import { Model } from '../../domain/shared/value-objects/model.js';
import {
  type CreateSkillInput,
  createSkill,
} from '../../domain/skill/skill.factory.js';
import type { SkillRepository } from '../../domain/skill/skill.repository.js';
import { SkillId } from '../../domain/skill/value-objects/skill-id.js';
import { SubAgentId } from '../../domain/subagent/value-objects/subagent-id.js';
import { SKILL_REPOSITORY } from '../../infrastructure/persistence/persistence.constants.js';
import {
  type CreateSkillRequestDto,
  SkillResponseDto,
  type UpdateSkillRequestDto,
} from '../dto/skill.dto.js';
import { hookRequestDtoToDomain } from '../mappers/hook.mapper.js';
import { skillToResponseDto } from '../mappers/skill.mapper.js';

@ApiTags('skills')
@Controller('skills')
export class SkillController {
  constructor(
    @Inject(SKILL_REPOSITORY)
    private readonly skillRepository: SkillRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all skills' })
  @ApiOkResponse({ description: 'List of skills', type: [SkillResponseDto] })
  async findAll(): Promise<SkillResponseDto[]> {
    const skills = await this.skillRepository.findAll();
    return skills.map(skillToResponseDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a skill by ID' })
  @ApiOkResponse({ description: 'The skill', type: SkillResponseDto })
  @ApiNotFoundResponse({ description: 'Skill not found' })
  async findById(@Param('id') id: string): Promise<SkillResponseDto> {
    const skillIdResult = SkillId.create(id);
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

    return skillToResponseDto(skill);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new skill' })
  @ApiCreatedResponse({ description: 'Skill created', type: SkillResponseDto })
  async create(@Body() dto: CreateSkillRequestDto): Promise<SkillResponseDto> {
    const input: CreateSkillInput = {
      name: dto.name,
      description: dto.description,
      content: dto.content,
    };

    if (dto.context !== undefined) {
      input.context = dto.context;
    }
    if (dto.disableModelInvocation !== undefined) {
      input.disableModelInvocation = dto.disableModelInvocation;
    }
    if (dto.allowedTools !== undefined) {
      input.allowedTools = dto.allowedTools;
    }
    if (dto.userInvocable !== undefined) {
      input.userInvocable = dto.userInvocable;
    }

    if (dto.model) {
      const modelResult = Model.create(dto.model.name, dto.model.version);
      if (!modelResult.ok) {
        throw new HttpException(
          modelResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      input.model = modelResult.value;
    }

    if (dto.agentRef) {
      const agentRefResult = SubAgentId.create(dto.agentRef);
      if (!agentRefResult.ok) {
        throw new HttpException(
          agentRefResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      input.agentRef = agentRefResult.value;
    }

    if (dto.hooks) {
      const hooks: Hook[] = [];
      for (const hookDto of dto.hooks) {
        const hookResult = hookRequestDtoToDomain(hookDto);
        if (!hookResult.ok) {
          throw new HttpException(
            hookResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        hooks.push(hookResult.value);
      }
      input.hooks = hooks;
    }

    const result = createSkill(input);
    if (!result.ok) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    await this.skillRepository.save(result.value);
    return skillToResponseDto(result.value);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a skill' })
  @ApiOkResponse({ description: 'Skill updated', type: SkillResponseDto })
  @ApiNotFoundResponse({ description: 'Skill not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSkillRequestDto,
  ): Promise<SkillResponseDto> {
    const skillIdResult = SkillId.create(id);
    if (!skillIdResult.ok) {
      throw new HttpException(
        skillIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const existingSkill = await this.skillRepository.findById(
      skillIdResult.value,
    );
    if (!existingSkill) {
      throw new HttpException('Skill not found', HttpStatus.NOT_FOUND);
    }

    const input: CreateSkillInput = {
      id,
      name: dto.name ?? existingSkill.name.value,
      description: dto.description ?? existingSkill.description.value,
      content: dto.content ?? existingSkill.content.value,
      disableModelInvocation:
        dto.disableModelInvocation ?? existingSkill.disableModelInvocation,
      userInvocable: dto.userInvocable ?? existingSkill.userInvocable,
    };

    // Handle context
    const contextValue = dto.context ?? existingSkill.context?.value;
    if (contextValue !== undefined) {
      input.context = contextValue;
    }

    // Handle allowedTools
    const allowedToolsValue =
      dto.allowedTools ??
      (existingSkill.allowedTools?.tools
        ? [...existingSkill.allowedTools.tools]
        : undefined);
    if (allowedToolsValue !== undefined) {
      input.allowedTools = allowedToolsValue;
    }

    // Handle model
    if (dto.model !== undefined) {
      if (dto.model) {
        const modelResult = Model.create(dto.model.name, dto.model.version);
        if (!modelResult.ok) {
          throw new HttpException(
            modelResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        input.model = modelResult.value;
      }
    } else if (existingSkill.model) {
      input.model = existingSkill.model;
    }

    // Handle agentRef
    if (dto.agentRef !== undefined) {
      if (dto.agentRef) {
        const agentRefResult = SubAgentId.create(dto.agentRef);
        if (!agentRefResult.ok) {
          throw new HttpException(
            agentRefResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        input.agentRef = agentRefResult.value;
      }
    } else if (existingSkill.agentRef) {
      input.agentRef = existingSkill.agentRef;
    }

    // Handle hooks
    if (dto.hooks !== undefined) {
      const hooks: Hook[] = [];
      for (const hookDto of dto.hooks) {
        const hookResult = hookRequestDtoToDomain(hookDto);
        if (!hookResult.ok) {
          throw new HttpException(
            hookResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        hooks.push(hookResult.value);
      }
      input.hooks = hooks;
    } else if (existingSkill.hooks.length > 0) {
      input.hooks = [...existingSkill.hooks];
    }

    const result = createSkill(input);
    if (!result.ok) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    await this.skillRepository.save(result.value);
    return skillToResponseDto(result.value);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a skill' })
  @ApiNoContentResponse({ description: 'Skill deleted' })
  @ApiNotFoundResponse({ description: 'Skill not found' })
  async delete(@Param('id') id: string): Promise<void> {
    const skillIdResult = SkillId.create(id);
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

    await this.skillRepository.delete(skillIdResult.value);
  }
}
