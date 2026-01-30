import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HookRequestDto, HookResponseDto } from './hook.dto.js';

export class ModelDto {
  @ApiProperty({
    description: 'Model name',
    enum: ['sonnet', 'opus', 'haiku', 'inherit'],
    example: 'sonnet',
    type: String,
  })
  name!: string;

  @ApiPropertyOptional({
    description: 'Model version (optional)',
    example: '3.5',
    type: String,
    nullable: true,
  })
  version?: string;
}

export class CreateSkillRequestDto {
  @ApiProperty({
    description: 'Unique name for the skill',
    example: 'code-reviewer',
    minLength: 1,
    maxLength: 100,
    type: String,
  })
  name!: string;

  @ApiProperty({
    description: 'Human-readable description of what the skill does',
    example: 'Reviews code for quality, security, and best practices',
    minLength: 1,
    maxLength: 1000,
  })
  description!: string;

  @ApiProperty({
    description: 'The prompt content that defines the skill behavior',
    example:
      'You are an expert code reviewer. Analyze the provided code for...',
    minLength: 1,
    maxLength: 100000,
  })
  content!: string;

  @ApiPropertyOptional({
    description: 'Additional context to include when the skill is invoked',
    example: 'Focus on TypeScript best practices',
  })
  context?: string;

  @ApiPropertyOptional({
    description: 'If true, the skill will not invoke the AI model',
    default: false,
  })
  disableModelInvocation?: boolean;

  @ApiPropertyOptional({
    description: 'List of tools this skill is allowed to use',
    type: [String],
    example: ['Read', 'Grep', 'Glob'],
  })
  allowedTools?: string[];

  @ApiPropertyOptional({
    description: 'AI model configuration for this skill',
    type: () => ModelDto,
  })
  model?: ModelDto;

  @ApiPropertyOptional({
    description: 'Reference to a subagent that executes this skill',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  agentRef?: string;

  @ApiPropertyOptional({
    description: 'Lifecycle hooks for this skill',
    type: () => [HookRequestDto],
  })
  hooks?: HookRequestDto[];

  @ApiPropertyOptional({
    description: 'If true, users can invoke this skill directly',
    default: false,
  })
  userInvocable?: boolean;
}

export class UpdateSkillRequestDto {
  @ApiPropertyOptional({
    description: 'Unique name for the skill',
    example: 'code-reviewer',
    minLength: 1,
    maxLength: 100,
    type: String,
  })
  name?: string;

  @ApiPropertyOptional({
    description: 'Human-readable description of what the skill does',
    example: 'Reviews code for quality, security, and best practices',
    minLength: 1,
    maxLength: 1000,
  })
  description?: string;

  @ApiPropertyOptional({
    description: 'The prompt content that defines the skill behavior',
    example:
      'You are an expert code reviewer. Analyze the provided code for...',
    minLength: 1,
    maxLength: 100000,
  })
  content?: string;

  @ApiPropertyOptional({
    description: 'Additional context to include when the skill is invoked',
    example: 'Focus on TypeScript best practices',
  })
  context?: string;

  @ApiPropertyOptional({
    description: 'If true, the skill will not invoke the AI model',
  })
  disableModelInvocation?: boolean;

  @ApiPropertyOptional({
    description: 'List of tools this skill is allowed to use',
    type: [String],
    example: ['Read', 'Grep', 'Glob'],
  })
  allowedTools?: string[];

  @ApiPropertyOptional({
    description: 'AI model configuration for this skill',
    type: () => ModelDto,
  })
  model?: ModelDto;

  @ApiPropertyOptional({
    description: 'Reference to a subagent that executes this skill',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  agentRef?: string;

  @ApiPropertyOptional({
    description: 'Lifecycle hooks for this skill',
    type: () => [HookRequestDto],
  })
  hooks?: HookRequestDto[];

  @ApiPropertyOptional({
    description: 'If true, users can invoke this skill directly',
  })
  userInvocable?: boolean;
}

export class SkillResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the skill',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  id!: string;

  @ApiProperty({
    description: 'Unique name for the skill',
    example: 'code-reviewer',
    type: String,
  })
  name!: string;

  @ApiProperty({
    description: 'Human-readable description of what the skill does',
    example: 'Reviews code for quality, security, and best practices',
  })
  description!: string;

  @ApiProperty({
    description: 'The prompt content that defines the skill behavior',
    example:
      'You are an expert code reviewer. Analyze the provided code for...',
  })
  content!: string;

  @ApiProperty({
    description: 'Additional context to include when the skill is invoked',
    example: 'Focus on TypeScript best practices',
    nullable: true,
    required: false,
  })
  context?: string;

  @ApiProperty({
    description: 'If true, the skill will not invoke the AI model',
    example: false,
  })
  disableModelInvocation!: boolean;

  @ApiProperty({
    description: 'List of tools this skill is allowed to use',
    type: [String],
    example: ['Read', 'Grep', 'Glob'],
  })
  allowedTools!: string[];

  @ApiProperty({
    description: 'AI model configuration for this skill',
    type: () => ModelDto,
    nullable: true,
    required: false,
  })
  model?: ModelDto;

  @ApiProperty({
    description: 'Reference to a subagent that executes this skill',
    example: '550e8400-e29b-41d4-a716-446655440000',
    nullable: true,
    required: false,
  })
  agentRef?: string;

  @ApiProperty({
    description: 'Lifecycle hooks for this skill',
    type: () => [HookResponseDto],
  })
  hooks!: HookResponseDto[];

  @ApiProperty({
    description: 'If true, users can invoke this skill directly',
    example: true,
  })
  userInvocable!: boolean;
}
