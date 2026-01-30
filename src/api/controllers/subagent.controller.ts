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
import { PermissionMode } from '../../domain/shared/value-objects/permission-mode.js';
import { SkillId } from '../../domain/skill/value-objects/skill-id.js';
import {
  type CreateSubAgentInput,
  createSubAgent,
} from '../../domain/subagent/subagent.factory.js';
import type { SubAgentRepository } from '../../domain/subagent/subagent.repository.js';
import { SubAgentId } from '../../domain/subagent/value-objects/subagent-id.js';
import { SUBAGENT_REPOSITORY } from '../../infrastructure/persistence/persistence.constants.js';
import {
  type CreateSubAgentRequestDto,
  SubAgentResponseDto,
  type UpdateSubAgentRequestDto,
} from '../dto/subagent.dto.js';
import { hookRequestDtoToDomain } from '../mappers/hook.mapper.js';
import { subAgentToResponseDto } from '../mappers/subagent.mapper.js';

@ApiTags('subagents')
@Controller('subagents')
export class SubAgentController {
  constructor(
    @Inject(SUBAGENT_REPOSITORY)
    private readonly subAgentRepository: SubAgentRepository,
  ) {}

  @Get()
  @ApiOperation({ summary: 'List all subagents' })
  @ApiOkResponse({
    description: 'List of subagents',
    type: [SubAgentResponseDto],
  })
  async findAll(): Promise<SubAgentResponseDto[]> {
    const subAgents = await this.subAgentRepository.findAll();
    return subAgents.map(subAgentToResponseDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a subagent by ID' })
  @ApiOkResponse({ description: 'The subagent', type: SubAgentResponseDto })
  @ApiNotFoundResponse({ description: 'SubAgent not found' })
  async findById(@Param('id') id: string): Promise<SubAgentResponseDto> {
    const subAgentIdResult = SubAgentId.create(id);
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

    return subAgentToResponseDto(subAgent);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new subagent' })
  @ApiCreatedResponse({
    description: 'SubAgent created',
    type: SubAgentResponseDto,
  })
  async create(
    @Body() dto: CreateSubAgentRequestDto,
  ): Promise<SubAgentResponseDto> {
    const input: CreateSubAgentInput = {
      name: dto.name,
      description: dto.description,
      content: dto.content,
    };

    if (dto.allowedTools !== undefined) {
      input.allowedTools = dto.allowedTools;
    }
    if (dto.disallowedTools !== undefined) {
      input.disallowedTools = dto.disallowedTools;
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

    if (dto.permissionMode) {
      const permissionModeResult = PermissionMode.create(dto.permissionMode);
      if (!permissionModeResult.ok) {
        throw new HttpException(
          permissionModeResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      input.permissionMode = permissionModeResult.value;
    }

    if (dto.skillRefs) {
      const skillRefs: SkillId[] = [];
      for (const refId of dto.skillRefs) {
        const skillRefResult = SkillId.create(refId);
        if (!skillRefResult.ok) {
          throw new HttpException(
            skillRefResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        skillRefs.push(skillRefResult.value);
      }
      input.skillRefs = skillRefs;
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

    const result = createSubAgent(input);
    if (!result.ok) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    await this.subAgentRepository.save(result.value);
    return subAgentToResponseDto(result.value);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update a subagent' })
  @ApiOkResponse({ description: 'SubAgent updated', type: SubAgentResponseDto })
  @ApiNotFoundResponse({ description: 'SubAgent not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSubAgentRequestDto,
  ): Promise<SubAgentResponseDto> {
    const subAgentIdResult = SubAgentId.create(id);
    if (!subAgentIdResult.ok) {
      throw new HttpException(
        subAgentIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const existingSubAgent = await this.subAgentRepository.findById(
      subAgentIdResult.value,
    );
    if (!existingSubAgent) {
      throw new HttpException('SubAgent not found', HttpStatus.NOT_FOUND);
    }

    const input: CreateSubAgentInput = {
      id,
      name: dto.name ?? existingSubAgent.name.value,
      description: dto.description ?? existingSubAgent.description.value,
      content: dto.content ?? existingSubAgent.content.value,
    };

    // Handle allowedTools
    const allowedToolsValue =
      dto.allowedTools ??
      (existingSubAgent.allowedTools?.tools
        ? [...existingSubAgent.allowedTools.tools]
        : undefined);
    if (allowedToolsValue !== undefined) {
      input.allowedTools = allowedToolsValue;
    }

    // Handle disallowedTools
    const disallowedToolsValue =
      dto.disallowedTools ??
      (existingSubAgent.disallowedTools?.tools
        ? [...existingSubAgent.disallowedTools.tools]
        : undefined);
    if (disallowedToolsValue !== undefined) {
      input.disallowedTools = disallowedToolsValue;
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
    } else if (existingSubAgent.model) {
      input.model = existingSubAgent.model;
    }

    // Handle permissionMode
    if (dto.permissionMode !== undefined) {
      if (dto.permissionMode) {
        const permissionModeResult = PermissionMode.create(dto.permissionMode);
        if (!permissionModeResult.ok) {
          throw new HttpException(
            permissionModeResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        input.permissionMode = permissionModeResult.value;
      }
    } else if (existingSubAgent.permissionMode) {
      input.permissionMode = existingSubAgent.permissionMode;
    }

    // Handle skillRefs
    if (dto.skillRefs !== undefined) {
      const skillRefs: SkillId[] = [];
      for (const refId of dto.skillRefs) {
        const skillRefResult = SkillId.create(refId);
        if (!skillRefResult.ok) {
          throw new HttpException(
            skillRefResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        skillRefs.push(skillRefResult.value);
      }
      input.skillRefs = skillRefs;
    } else if (existingSubAgent.skillRefs.length > 0) {
      input.skillRefs = [...existingSubAgent.skillRefs];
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
    } else if (existingSubAgent.hooks.length > 0) {
      input.hooks = [...existingSubAgent.hooks];
    }

    const result = createSubAgent(input);
    if (!result.ok) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    await this.subAgentRepository.save(result.value);
    return subAgentToResponseDto(result.value);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a subagent' })
  @ApiNoContentResponse({ description: 'SubAgent deleted' })
  @ApiNotFoundResponse({ description: 'SubAgent not found' })
  async delete(@Param('id') id: string): Promise<void> {
    const subAgentIdResult = SubAgentId.create(id);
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

    await this.subAgentRepository.delete(subAgentIdResult.value);
  }
}
