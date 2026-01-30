import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class WebhookConfigRequestDto {
  @ApiProperty({
    description: 'URL to call when callback triggers',
    example: 'https://api.example.com/webhook',
    maxLength: 2048,
  })
  url!: string;

  @ApiPropertyOptional({
    description: 'HTTP method (GET, POST, PUT, PATCH, DELETE)',
    example: 'POST',
    default: 'POST',
    enum: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  })
  method?: string;

  @ApiPropertyOptional({
    description: 'Custom HTTP headers to include',
    example: { Authorization: 'Bearer token123' },
    type: 'object',
    additionalProperties: { type: 'string' },
  })
  headers?: Record<string, string>;

  @ApiPropertyOptional({
    description: 'Number of retry attempts on failure',
    example: 3,
    default: 3,
    minimum: 0,
    maximum: 10,
  })
  retryCount?: number;

  @ApiPropertyOptional({
    description: 'Timeout in milliseconds',
    example: 30000,
    default: 30000,
    minimum: 1000,
    maximum: 300000,
  })
  timeoutMs?: number;

  @ApiPropertyOptional({
    description: 'Include task result in webhook payload',
    example: true,
    default: true,
  })
  includeResult?: boolean;
}

export class ReportToConfigRequestDto {
  @ApiProperty({
    description: 'ID of the identity to create a task for',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  targetIdentityId!: string;

  @ApiProperty({
    description: 'Title for the created task',
    example: 'ReviewCompletedTask',
    minLength: 1,
    maxLength: 100,
  })
  taskTitle!: string;

  @ApiProperty({
    description:
      'Template for the task prompt. Supports: {{result}}, {{error}}, {{status}}, {{sourceTaskId}}, {{sourceTaskTitle}}, {{sourceIdentityName}}',
    example:
      'An employee task has {{status}}.\n\nTask: {{sourceTaskTitle}}\nResult: {{result}}\n\nPlease review.',
    minLength: 1,
    maxLength: 100000,
  })
  taskPromptTemplate!: string;

  @ApiPropertyOptional({
    description: 'Priority for the created task (1-10)',
    example: 5,
    default: 5,
    minimum: 1,
    maximum: 10,
  })
  priority?: number;
}

export class CreateCallbackRequestDto {
  @ApiProperty({
    description: 'Type of callback',
    example: 'webhook',
    enum: ['webhook', 'report_to'],
  })
  type!: string;

  @ApiPropertyOptional({
    description:
      'Configuration for webhook callback (required if type is webhook)',
    type: WebhookConfigRequestDto,
  })
  webhookConfig?: WebhookConfigRequestDto;

  @ApiPropertyOptional({
    description:
      'Configuration for report_to callback (required if type is report_to)',
    type: ReportToConfigRequestDto,
  })
  reportToConfig?: ReportToConfigRequestDto;

  @ApiPropertyOptional({
    description: 'Trigger callback when task completes successfully',
    example: true,
    default: true,
  })
  triggerOnSuccess?: boolean;

  @ApiPropertyOptional({
    description: 'Trigger callback when task fails',
    example: true,
    default: true,
  })
  triggerOnFailure?: boolean;
}

export class WebhookConfigResponseDto {
  @ApiProperty({ example: 'https://api.example.com/webhook' })
  url!: string;

  @ApiProperty({ example: 'POST' })
  method!: string;

  @ApiProperty({ example: { Authorization: 'Bearer token123' } })
  headers!: Record<string, string>;

  @ApiProperty({ example: 3 })
  retryCount!: number;

  @ApiProperty({ example: 30000 })
  timeoutMs!: number;

  @ApiProperty({ example: true })
  includeResult!: boolean;
}

export class ReportToConfigResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  targetIdentityId!: string;

  @ApiProperty({ example: 'ReviewCompletedTask' })
  taskTitle!: string;

  @ApiProperty({ example: 'An employee task has {{status}}...' })
  taskPromptTemplate!: string;

  @ApiProperty({ example: 5 })
  priority!: number;
}

export class CallbackResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the callback',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  id!: string;

  @ApiProperty({
    description: 'Type of callback',
    example: 'webhook',
    enum: ['webhook', 'report_to'],
  })
  type!: string;

  @ApiPropertyOptional({
    description: 'Webhook configuration (present if type is webhook)',
    type: WebhookConfigResponseDto,
  })
  webhookConfig?: WebhookConfigResponseDto;

  @ApiPropertyOptional({
    description: 'Report-to configuration (present if type is report_to)',
    type: ReportToConfigResponseDto,
  })
  reportToConfig?: ReportToConfigResponseDto;

  @ApiProperty({ example: true })
  triggerOnSuccess!: boolean;

  @ApiProperty({ example: true })
  triggerOnFailure!: boolean;
}
