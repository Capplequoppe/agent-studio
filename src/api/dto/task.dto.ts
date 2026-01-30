import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CallbackResponseDto,
  CreateCallbackRequestDto,
} from './callback.dto.js';

export class CreateTaskRequestDto {
  @ApiProperty({
    description: 'Title for the task',
    example: 'refactorModule',
    minLength: 1,
    maxLength: 100,
  })
  title!: string;

  @ApiProperty({
    description: 'The prompt/instruction for the task to execute',
    example: 'Refactor the user authentication module to use JWT tokens',
    minLength: 1,
    maxLength: 100000,
  })
  prompt!: string;

  @ApiPropertyOptional({
    description: 'Priority of the task (1-10, higher is more important)',
    example: 5,
    minimum: 1,
    maximum: 10,
    default: 5,
  })
  priority?: number;

  @ApiPropertyOptional({
    description: 'Format for the task result output',
    example: 'text',
    enum: ['json', 'text'],
    default: 'text',
  })
  resultFormat?: string;

  @ApiProperty({
    description: 'ID of the identity (persona) to execute this task',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  identityRef!: string;

  @ApiPropertyOptional({
    description:
      'Task-specific callbacks (override or append to identity defaults)',
    type: [CreateCallbackRequestDto],
  })
  callbacks?: CreateCallbackRequestDto[];

  @ApiPropertyOptional({
    description:
      'How to merge task callbacks with identity defaults: "append" (default) adds task callbacks after identity defaults, "replace" uses only task callbacks',
    example: 'append',
    enum: ['append', 'replace'],
    default: 'append',
  })
  callbackMergeStrategy?: string;
}

export class UpdateTaskRequestDto {
  @ApiPropertyOptional({
    description: 'Title for the task',
    example: 'refactorModule',
    minLength: 1,
    maxLength: 100,
  })
  title?: string;

  @ApiPropertyOptional({
    description: 'The prompt/instruction for the task to execute',
    example: 'Refactor the user authentication module to use JWT tokens',
    minLength: 1,
    maxLength: 100000,
  })
  prompt?: string;

  @ApiPropertyOptional({
    description: 'Priority of the task (1-10, higher is more important)',
    example: 5,
    minimum: 1,
    maximum: 10,
  })
  priority?: number;

  @ApiPropertyOptional({
    description: 'Format for the task result output',
    example: 'text',
    enum: ['json', 'text'],
  })
  resultFormat?: string;

  @ApiPropertyOptional({
    description: 'Task-specific callbacks',
    type: [CreateCallbackRequestDto],
  })
  callbacks?: CreateCallbackRequestDto[];

  @ApiPropertyOptional({
    description: 'How to merge task callbacks with identity defaults',
    example: 'append',
    enum: ['append', 'replace'],
  })
  callbackMergeStrategy?: string;
}

export class TaskResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the task',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id!: string;

  @ApiProperty({
    description: 'Task title',
    example: 'refactorModule',
  })
  title!: string;

  @ApiProperty({
    description: 'The task prompt/instruction',
    example: 'Refactor the user authentication module to use JWT tokens',
  })
  prompt!: string;

  @ApiProperty({
    description: 'Current status of the task',
    example: 'pending',
    enum: ['pending', 'in_progress', 'completed', 'failed', 'cancelled'],
  })
  status!: string;

  @ApiProperty({
    description: 'Task priority (1-10)',
    example: 5,
  })
  priority!: number;

  @ApiProperty({
    description: 'Format for the task result output',
    example: 'text',
    enum: ['json', 'text'],
  })
  resultFormat!: string;

  @ApiProperty({
    description: 'ID of the identity executing this task',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  identityRef!: string;

  @ApiPropertyOptional({
    description: 'ID of the session created for this task (when started)',
    example: '660e8400-e29b-41d4-a716-446655440001',
  })
  sessionRef?: string;

  @ApiPropertyOptional({
    description: 'Result of the completed task',
    example: 'Module refactored successfully with 15 files changed',
  })
  result?: string;

  @ApiPropertyOptional({
    description: 'Error message if task failed',
    example: 'Failed to connect to database',
  })
  error?: string;

  @ApiProperty({
    description: 'When the task was created',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt!: string;

  @ApiPropertyOptional({
    description: 'When the task was started',
    example: '2024-01-15T10:31:00Z',
  })
  startedAt?: string;

  @ApiPropertyOptional({
    description: 'When the task was completed/failed/cancelled',
    example: '2024-01-15T10:45:00Z',
  })
  completedAt?: string;

  @ApiProperty({
    description: 'Task-specific callbacks',
    type: [CallbackResponseDto],
  })
  callbacks!: CallbackResponseDto[];

  @ApiPropertyOptional({
    description: 'How task callbacks are merged with identity defaults',
    example: 'append',
    enum: ['append', 'replace'],
  })
  callbackMergeStrategy?: string;

  @ApiPropertyOptional({
    description:
      'ID of the task that triggered this task (for callback chains)',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  sourceTaskId?: string;

  @ApiProperty({
    description: 'Depth in the callback chain (0 for root tasks)',
    example: 0,
  })
  chainDepth!: number;
}

export class TaskExecutionResponseDto {
  @ApiProperty({
    description: 'The started task',
    type: TaskResponseDto,
  })
  task!: TaskResponseDto;

  @ApiProperty({
    description: 'ID of the created session',
    example: '660e8400-e29b-41d4-a716-446655440001',
  })
  sessionId!: string;

  @ApiProperty({
    description: 'Working directory where the identity was deployed',
    example: '.deployments/alex',
  })
  workingDirectory!: string;
}
