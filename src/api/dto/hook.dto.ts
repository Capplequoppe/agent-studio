import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { HookLocationType } from '../../domain/hook/value-objects/hook-location.js';
import type { HookTypeValue } from '../../domain/hook/value-objects/hook-type.js';

export class HookRequestDto {
  @ApiPropertyOptional({
    description:
      'Unique identifier for the hook (auto-generated if not provided)',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  id?: string;

  @ApiProperty({
    description: 'Lifecycle event where the hook triggers',
    enum: [
      'PreToolExecution',
      'PostToolExecution',
      'PreUserInput',
      'PostUserInput',
      'PreModelResponse',
      'PostModelResponse',
      'SessionStart',
      'SessionEnd',
      'SessionPause',
      'SessionResume',
      'OnError',
      'OnNotification',
    ],
    example: 'PreToolExecution',
  })
  location!: HookLocationType;

  @ApiProperty({
    description: 'Type of hook action',
    enum: ['prompt', 'command'],
    example: 'prompt',
  })
  type!: HookTypeValue;

  @ApiPropertyOptional({
    description: 'Shell command to execute (required when type is "command")',
    example: 'npm run lint',
  })
  command?: string;

  @ApiPropertyOptional({
    description: 'Prompt text to inject (required when type is "prompt")',
    example: 'Remember to follow coding best practices',
  })
  prompt?: string;
}

export class HookResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the hook',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  id!: string;

  @ApiProperty({
    description: 'Lifecycle event where the hook triggers',
    enum: [
      'PreToolExecution',
      'PostToolExecution',
      'PreUserInput',
      'PostUserInput',
      'PreModelResponse',
      'PostModelResponse',
      'SessionStart',
      'SessionEnd',
      'SessionPause',
      'SessionResume',
      'OnError',
      'OnNotification',
    ],
    example: 'PreToolExecution',
    type: String,
  })
  location!: HookLocationType;

  @ApiProperty({
    description: 'Type of hook action',
    enum: ['prompt', 'command'],
    example: 'prompt',
    type: String,
  })
  type!: HookTypeValue;

  @ApiPropertyOptional({
    description: 'Shell command to execute',
    example: 'npm run lint',
    type: String,
  })
  command?: string;

  @ApiPropertyOptional({
    description: 'Prompt text to inject',
    example: 'Remember to follow coding best practices',
    type: String,
  })
  prompt?: string;
}
