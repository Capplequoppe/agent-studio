import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SessionResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the session',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id!: string;

  @ApiProperty({
    description: 'Working directory where the session runs',
    example: '.deployments/alex',
  })
  workingDirectory!: string;

  @ApiPropertyOptional({
    description: 'SDK session ID from Claude Agent SDK',
    example: 'sdk-session-123',
  })
  sdkSessionId?: string;

  @ApiProperty({
    description: 'Current status of the session',
    example: 'running',
    enum: ['pending', 'running', 'stopped', 'error'],
  })
  status!: string;

  @ApiPropertyOptional({
    description: 'Error message if session is in error state',
    example: 'Connection timeout',
  })
  errorMessage?: string;

  @ApiProperty({
    description: 'Model used for this session',
    example: 'claude-sonnet-4-5-20250929',
  })
  model!: string;

  @ApiProperty({
    description: 'Number of messages in the conversation history',
    example: 15,
  })
  messageCount!: number;

  @ApiProperty({
    description: 'When the session was created',
    example: '2024-01-15T10:30:00Z',
  })
  createdAt!: string;

  @ApiProperty({
    description: 'When the session was last updated',
    example: '2024-01-15T10:31:00Z',
  })
  updatedAt!: string;

  @ApiProperty({
    description: 'Whether the session is currently active',
    example: true,
  })
  isActive!: boolean;
}

export class SessionMessageDto {
  @ApiProperty({
    description: 'Type of message',
    example: 'assistant',
    enum: [
      'assistant',
      'user',
      'system',
      'result',
      'stream_event',
      'tool_progress',
      'error',
    ],
  })
  type!: string;

  @ApiProperty({
    description: 'Message content',
    example: 'I will help you refactor the module...',
  })
  content!: string;

  @ApiProperty({
    description: 'Unique message identifier',
    example: 'msg-123',
  })
  uuid!: string;

  @ApiProperty({
    description: 'Session ID this message belongs to',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  sessionId!: string;
}

export class SendMessageRequestDto {
  @ApiProperty({
    description: 'Message to send to the session',
    example: 'Please also add unit tests for the refactored code',
    minLength: 1,
    maxLength: 100000,
  })
  message!: string;
}

export class SendMessageResponseDto {
  @ApiProperty({
    description: 'Whether the message was sent successfully',
    example: true,
  })
  success!: boolean;

  @ApiPropertyOptional({
    description: 'Error message if sending failed',
    example: 'Session is not active',
  })
  error?: string;
}
