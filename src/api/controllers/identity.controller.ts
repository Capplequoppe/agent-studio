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
import {
  type CreateIdentityInput,
  createIdentity,
} from '../../domain/identity/identity.factory.js';
import type { IdentityRepository } from '../../domain/identity/identity.repository.js';
import { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import { isOk } from '../../domain/shared/result.js';
import { SkillId } from '../../domain/skill/value-objects/skill-id.js';
import { SubAgentId } from '../../domain/subagent/value-objects/subagent-id.js';
import { IDENTITY_REPOSITORY } from '../../infrastructure/persistence/persistence.constants.js';
import {
  type CreateIdentityRequestDto,
  IdentityResponseDto,
  type UpdateIdentityRequestDto,
} from '../dto/identity.dto.js';
import { requestDtosToCallbacks } from '../mappers/callback.mapper.js';
import { identityToResponseDto } from '../mappers/identity.mapper.js';

@ApiTags('identities')
@Controller('identities')
export class IdentityController {
  constructor(
    @Inject(IDENTITY_REPOSITORY)
    private readonly identityRepository: IdentityRepository,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List all personas',
    description: 'Retrieve all configured AI agent personas',
  })
  @ApiOkResponse({
    description: 'List of personas',
    type: [IdentityResponseDto],
  })
  async findAll(): Promise<IdentityResponseDto[]> {
    const identities = await this.identityRepository.findAll();
    return identities.map(identityToResponseDto);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a persona by ID',
    description:
      'Retrieve a specific AI agent persona by its unique identifier',
  })
  @ApiOkResponse({ description: 'The persona', type: IdentityResponseDto })
  @ApiNotFoundResponse({ description: 'Persona not found' })
  async findById(@Param('id') id: string): Promise<IdentityResponseDto> {
    const identityIdResult = IdentityId.create(id);
    if (!identityIdResult.ok) {
      throw new HttpException(
        identityIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const identity = await this.identityRepository.findById(
      identityIdResult.value,
    );
    if (!identity) {
      throw new HttpException('Identity not found', HttpStatus.NOT_FOUND);
    }

    return identityToResponseDto(identity);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a new persona',
    description:
      'Create a new AI agent persona with a unique identity, skills, and capabilities',
  })
  @ApiCreatedResponse({
    description: 'Persona created successfully',
    type: IdentityResponseDto,
  })
  async create(
    @Body() dto: CreateIdentityRequestDto,
  ): Promise<IdentityResponseDto> {
    const input: CreateIdentityInput = {
      name: dto.name,
      description: dto.description,
      content: dto.content,
    };

    if (dto.subAgentRefs) {
      input.subAgentRefs = dto.subAgentRefs.map((id) => {
        const result = SubAgentId.create(id);
        if (!result.ok) {
          throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
        }
        return result.value;
      });
    }

    if (dto.skillRefs) {
      input.skillRefs = dto.skillRefs.map((id) => {
        const result = SkillId.create(id);
        if (!result.ok) {
          throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
        }
        return result.value;
      });
    }

    if (dto.defaultCallbacks && dto.defaultCallbacks.length > 0) {
      const callbacksResult = requestDtosToCallbacks(dto.defaultCallbacks);
      if (!isOk(callbacksResult)) {
        throw new HttpException(
          callbacksResult.error.message,
          HttpStatus.BAD_REQUEST,
        );
      }
      input.defaultCallbacks = callbacksResult.value;
    }

    const result = createIdentity(input);
    if (!result.ok) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    await this.identityRepository.save(result.value);
    return identityToResponseDto(result.value);
  }

  @Put(':id')
  @ApiOperation({
    summary: 'Update a persona',
    description: 'Update an existing persona configuration',
  })
  @ApiOkResponse({
    description: 'Persona updated successfully',
    type: IdentityResponseDto,
  })
  @ApiNotFoundResponse({ description: 'Persona not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateIdentityRequestDto,
  ): Promise<IdentityResponseDto> {
    const identityIdResult = IdentityId.create(id);
    if (!identityIdResult.ok) {
      throw new HttpException(
        identityIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const existingIdentity = await this.identityRepository.findById(
      identityIdResult.value,
    );
    if (!existingIdentity) {
      throw new HttpException('Identity not found', HttpStatus.NOT_FOUND);
    }

    const input: CreateIdentityInput = {
      id,
      name: dto.name ?? existingIdentity.name.value,
      description: dto.description ?? existingIdentity.description.value,
      content: dto.content ?? existingIdentity.content.value,
    };

    if (dto.subAgentRefs) {
      input.subAgentRefs = dto.subAgentRefs.map((refId) => {
        const result = SubAgentId.create(refId);
        if (!result.ok) {
          throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
        }
        return result.value;
      });
    } else {
      input.subAgentRefs = [...existingIdentity.subAgentRefs];
    }

    if (dto.skillRefs) {
      input.skillRefs = dto.skillRefs.map((refId) => {
        const result = SkillId.create(refId);
        if (!result.ok) {
          throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
        }
        return result.value;
      });
    } else {
      input.skillRefs = [...existingIdentity.skillRefs];
    }

    if (dto.defaultCallbacks !== undefined) {
      if (dto.defaultCallbacks.length > 0) {
        const callbacksResult = requestDtosToCallbacks(dto.defaultCallbacks);
        if (!isOk(callbacksResult)) {
          throw new HttpException(
            callbacksResult.error.message,
            HttpStatus.BAD_REQUEST,
          );
        }
        input.defaultCallbacks = callbacksResult.value;
      } else {
        input.defaultCallbacks = [];
      }
    } else {
      input.defaultCallbacks = [...existingIdentity.defaultCallbacks];
    }

    const result = createIdentity(input);
    if (!result.ok) {
      throw new HttpException(result.error.message, HttpStatus.BAD_REQUEST);
    }

    await this.identityRepository.save(result.value);
    return identityToResponseDto(result.value);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete a persona',
    description: 'Permanently delete an AI agent persona',
  })
  @ApiNoContentResponse({ description: 'Persona deleted successfully' })
  @ApiNotFoundResponse({ description: 'Persona not found' })
  async delete(@Param('id') id: string): Promise<void> {
    const identityIdResult = IdentityId.create(id);
    if (!identityIdResult.ok) {
      throw new HttpException(
        identityIdResult.error.message,
        HttpStatus.BAD_REQUEST,
      );
    }

    const identity = await this.identityRepository.findById(
      identityIdResult.value,
    );
    if (!identity) {
      throw new HttpException('Identity not found', HttpStatus.NOT_FOUND);
    }

    await this.identityRepository.delete(identityIdResult.value);
  }
}
