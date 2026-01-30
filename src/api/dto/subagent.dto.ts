import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { PermissionModeType } from '../../domain/shared/value-objects/permission-mode.js';
import { HookRequestDto, HookResponseDto } from './hook.dto.js';
import { ModelDto } from './skill.dto.js';

export class CreateSubAgentRequestDto {
  @ApiProperty({
    description: 'Unique name for the subagent',
    example: 'security-auditor',
    minLength: 1,
    maxLength: 100,
    type: String,
  })
  name!: string;

  @ApiProperty({
    description: 'Human-readable description of the subagent purpose',
    example: 'Specialized agent for security vulnerability analysis',
    minLength: 1,
    maxLength: 1000,
  })
  description!: string;

  @ApiProperty({
    description: 'The system prompt that defines the subagent behavior',
    example: 'You are a security expert. Analyze code for vulnerabilities...',
    minLength: 1,
    maxLength: 100000,
  })
  content!: string;

  @ApiPropertyOptional({
    description: 'List of tools this subagent is allowed to use',
    type: [String],
    example: ['Read', 'Grep', 'Bash'],
  })
  allowedTools?: string[];

  @ApiPropertyOptional({
    description: 'List of tools this subagent is NOT allowed to use',
    type: [String],
    example: ['Write', 'Edit'],
  })
  disallowedTools?: string[];

  @ApiPropertyOptional({
    description: 'AI model configuration for this subagent',
    type: () => ModelDto,
  })
  model?: ModelDto;

  @ApiPropertyOptional({
    description: 'Permission mode for the subagent',
    enum: ['default', 'acceptEdits', 'dontAsk', 'bypassPermissions', 'plan'],
    example: 'default',
  })
  permissionMode?: PermissionModeType;

  @ApiPropertyOptional({
    description: 'References to skills this subagent can use',
    type: [String],
    example: ['550e8400-e29b-41d4-a716-446655440000'],
  })
  skillRefs?: string[];

  @ApiPropertyOptional({
    description: 'Lifecycle hooks for this subagent',
    type: () => [HookRequestDto],
  })
  hooks?: HookRequestDto[];
}

export class UpdateSubAgentRequestDto {
  @ApiPropertyOptional({
    description: 'Unique name for the subagent',
    example: 'security-auditor',
    minLength: 1,
    maxLength: 100,
    type: String,
  })
  name?: string;

  @ApiPropertyOptional({
    description: 'Human-readable description of the subagent purpose',
    example: 'Specialized agent for security vulnerability analysis',
    minLength: 1,
    maxLength: 1000,
  })
  description?: string;

  @ApiPropertyOptional({
    description: 'The system prompt that defines the subagent behavior',
    example: 'You are a security expert. Analyze code for vulnerabilities...',
    minLength: 1,
    maxLength: 100000,
  })
  content?: string;

  @ApiPropertyOptional({
    description: 'List of tools this subagent is allowed to use',
    type: [String],
    example: ['Read', 'Grep', 'Bash'],
  })
  allowedTools?: string[];

  @ApiPropertyOptional({
    description: 'List of tools this subagent is NOT allowed to use',
    type: [String],
    example: ['Write', 'Edit'],
  })
  disallowedTools?: string[];

  @ApiPropertyOptional({
    description: 'AI model configuration for this subagent',
    type: () => ModelDto,
  })
  model?: ModelDto;

  @ApiPropertyOptional({
    description: 'Permission mode for the subagent',
    enum: ['default', 'acceptEdits', 'dontAsk', 'bypassPermissions', 'plan'],
    example: 'default',
  })
  permissionMode?: PermissionModeType;

  @ApiPropertyOptional({
    description: 'References to skills this subagent can use',
    type: [String],
    example: ['550e8400-e29b-41d4-a716-446655440000'],
  })
  skillRefs?: string[];

  @ApiPropertyOptional({
    description: 'Lifecycle hooks for this subagent',
    type: () => [HookRequestDto],
  })
  hooks?: HookRequestDto[];
}

export class SubAgentResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the subagent',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  id!: string;

  @ApiProperty({
    description: 'Unique name for the subagent',
    example: 'security-auditor',
    type: String,
  })
  name!: string;

  @ApiProperty({
    description: 'Human-readable description of the subagent purpose',
    example: 'Specialized agent for security vulnerability analysis',
  })
  description!: string;

  @ApiProperty({
    description: 'The system prompt that defines the subagent behavior',
    example: 'You are a security expert. Analyze code for vulnerabilities...',
  })
  content!: string;

  @ApiProperty({
    description: 'List of tools this subagent is allowed to use',
    type: [String],
    example: ['Read', 'Grep', 'Bash'],
  })
  allowedTools!: string[];

  @ApiProperty({
    description: 'List of tools this subagent is NOT allowed to use',
    type: [String],
    example: ['Write', 'Edit'],
  })
  disallowedTools!: string[];

  @ApiProperty({
    description: 'AI model configuration for this subagent',
    type: () => ModelDto,
    nullable: true,
    required: false,
  })
  model?: ModelDto;

  @ApiProperty({
    description: 'Permission mode for the subagent',
    enum: ['default', 'acceptEdits', 'dontAsk', 'bypassPermissions', 'plan'],
    example: 'default',
    nullable: true,
    required: false,
  })
  permissionMode?: PermissionModeType;

  @ApiProperty({
    description: 'References to skills this subagent can use',
    type: [String],
    example: ['550e8400-e29b-41d4-a716-446655440000'],
  })
  skillRefs!: string[];

  @ApiProperty({
    description: 'Lifecycle hooks for this subagent',
    type: () => [HookResponseDto],
  })
  hooks!: HookResponseDto[];
}
