import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsDateString,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

// Dependency DTOs (moved here to avoid circular dependency)

export class DependencyResponseDto {
  @ApiProperty({
    description: 'The ID of the work item that depends on another',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  fromId!: string;

  @ApiProperty({
    description: 'The ID of the work item that is being depended on',
    example: '550e8400-e29b-41d4-a716-446655440001',
    type: String,
  })
  @IsUUID()
  toId!: string;
}

// WorkItem DTOs (moved here to avoid circular dependency)

export class WorkItemResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the work item',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  id!: string;

  @ApiProperty({
    description: 'The title of the work item',
    example: 'Create component library',
    type: String,
  })
  @IsString()
  title!: string;

  @ApiProperty({
    description: 'A brief description of the work item',
    example: 'Design and implement a reusable component library',
    type: String,
  })
  @IsString()
  description!: string;

  @ApiProperty({
    description: 'The status of the work item',
    example: 'ready',
    enum: [
      'draft',
      'ready',
      'in_progress',
      'completed',
      'failed',
      'blocked',
      'cancelled',
    ],
  })
  @IsString()
  status!: string;

  @ApiProperty({
    description: 'The priority of the work item',
    example: 'high',
    enum: ['low', 'medium', 'high', 'critical'],
  })
  @IsString()
  priority!: string;

  @ApiProperty({
    description: 'The epic this work item belongs to',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  epicRef!: string;

  @ApiProperty({
    description: 'The task reference for this work item',
    example: '550e8400-e29b-41d4-a716-446655440001',
    type: String,
    nullable: true,
  })
  @IsUUID()
  @IsOptional()
  taskRef?: string | null;

  @ApiProperty({
    description: 'Acceptance criteria for the work item',
    example: [
      'Component library has 10+ components',
      'All components are documented',
    ],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  acceptanceCriteria!: string[];

  @ApiProperty({
    description: 'Markdown body content',
    example: 'Detailed work item body in markdown format',
    type: String,
  })
  @IsString()
  body!: string;

  @ApiPropertyOptional({
    description: 'Template-specific metadata',
    example: {
      templateType: 'execution-plan',
      data: { files: ['src/file.ts'], testCases: 'Test case details' },
    },
    nullable: true,
  })
  @IsOptional()
  metadata?: { templateType: string; data: Record<string, unknown> } | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: ['src/components/Button.tsx', 'src/components/Input.tsx'],
    type: [String],
    nullable: true,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  files?: string[] | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Test with valid input\nTest with edge cases\nTest error handling',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  testCases?: string | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Consider performance implications\nHandle edge cases carefully',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  additionalNotes?: string | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Depends on task 1.1\nRequires domain layer completion',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  architectureNotes?: string | null;

  @ApiProperty({
    description: 'The remote reference for the work item',
    example: 'main',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  remoteRef?: string | null;

  @ApiProperty({
    description: 'Timestamp when the work item was created',
    example: '2023-01-01T00:00:00.000Z',
    type: String,
  })
  @IsDateString()
  createdAt!: Date;

  @ApiProperty({
    description: 'Timestamp when the work item was last updated',
    example: '2023-01-01T00:00:00.000Z',
    type: String,
  })
  @IsDateString()
  updatedAt!: Date;
}

// Epic DTOs (moved here to avoid circular dependency)

export class EpicResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the epic',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  id!: string;

  @ApiProperty({
    description: 'The title of the epic',
    example: 'Design System Implementation',
    type: String,
  })
  @IsString()
  title!: string;

  @ApiProperty({
    description: 'A brief description of the epic',
    example:
      'Implement the company design system with components and guidelines',
    type: String,
  })
  @IsString()
  description!: string;

  @ApiProperty({
    description: 'The status of the epic',
    example: 'active',
    enum: ['draft', 'active', 'completed', 'cancelled'],
  })
  @IsString()
  status!: string;

  @ApiProperty({
    description: 'The order of the epic in the plan',
    example: 1,
    type: Number,
  })
  @IsNumber()
  order!: number;

  @ApiPropertyOptional({
    description: 'Reference to the parent epic if this is a nested epic',
    example: '550e8400-e29b-41d4-a716-446655440001',
    type: String,
    nullable: true,
  })
  @IsUUID()
  @IsOptional()
  parentEpicRef?: string | null;

  @ApiProperty({
    description: 'The remote reference for the epic',
    example: 'main',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  remoteRef?: string | null;

  @ApiProperty({
    description: 'Timestamp when the epic was created',
    example: '2023-01-01T00:00:00.000Z',
    type: String,
  })
  @IsDateString()
  createdAt!: Date;

  @ApiProperty({
    description: 'Timestamp when the epic was last updated',
    example: '2023-01-01T00:00:00.000Z',
    type: String,
  })
  @IsDateString()
  updatedAt!: Date;
}

// Plan DTOs

export class CreatePlanRequestDto {
  @ApiProperty({
    description: 'The title of the plan',
    example: 'Website Redesign Project',
    type: String,
  })
  @IsString()
  title!: string;

  @ApiProperty({
    description: 'A brief description of the plan',
    example:
      'Complete overhaul of company website with new design and features',
    type: String,
  })
  @IsString()
  description!: string;
}

export class UpdatePlanRequestDto {
  @ApiPropertyOptional({
    description: 'The title of the plan',
    example: 'Website Redesign Project',
    type: String,
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({
    description: 'A brief description of the plan',
    example:
      'Complete overhaul of company website with new design and features',
    type: String,
  })
  @IsString()
  @IsOptional()
  description?: string;
}

export class PlanResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the plan',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  id!: string;

  @ApiProperty({
    description: 'The title of the plan',
    example: 'Website Redesign Project',
    type: String,
  })
  @IsString()
  title!: string;

  @ApiProperty({
    description: 'A brief description of the plan',
    example:
      'Complete overhaul of company website with new design and features',
    type: String,
  })
  @IsString()
  description!: string;

  @ApiProperty({
    description: 'The remote reference for the plan',
    example: 'main',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  remoteRef?: string | null;

  @ApiProperty({
    description: 'All epics in the plan',
    type: [EpicResponseDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EpicResponseDto)
  epics!: EpicResponseDto[];

  @ApiProperty({
    description: 'All work items in the plan',
    type: [WorkItemResponseDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkItemResponseDto)
  workItems!: WorkItemResponseDto[];

  @ApiProperty({
    description: 'All dependencies in the plan',
    type: [DependencyResponseDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DependencyResponseDto)
  dependencies!: DependencyResponseDto[];

  @ApiProperty({
    description: 'Timestamp when the plan was created',
    example: '2023-01-01T00:00:00.000Z',
    type: String,
  })
  @IsDateString()
  createdAt!: Date;

  @ApiProperty({
    description: 'Timestamp when the plan was last updated',
    example: '2023-01-01T00:00:00.000Z',
    type: String,
  })
  @IsDateString()
  updatedAt!: Date;
}

// Epic DTOs

export class CreateEpicRequestDto {
  @ApiProperty({
    description: 'The title of the epic',
    example: 'Design System Implementation',
    type: String,
  })
  @IsString()
  title!: string;

  @ApiProperty({
    description: 'A brief description of the epic',
    example:
      'Implement the company design system with components and guidelines',
    type: String,
  })
  @IsString()
  description!: string;

  @ApiProperty({
    description: 'The order of the epic in the plan',
    example: 1,
    type: Number,
  })
  @IsNumber()
  order!: number;

  @ApiPropertyOptional({
    description: 'Reference to the parent epic if this is a nested epic',
    example: '550e8400-e29b-41d4-a716-446655440001',
    type: String,
    nullable: true,
  })
  @IsUUID()
  @IsOptional()
  parentEpicRef?: string | null;
}

export class UpdateEpicRequestDto {
  @ApiPropertyOptional({
    description: 'The title of the epic',
    example: 'Design System Implementation',
    type: String,
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({
    description: 'A brief description of the epic',
    example:
      'Implement the company design system with components and guidelines',
    type: String,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'The order of the epic in the plan',
    example: 1,
    type: Number,
  })
  @IsNumber()
  @IsOptional()
  order?: number;
}

// WorkItem DTOs

export class CreateWorkItemRequestDto {
  @ApiProperty({
    description: 'The title of the work item',
    example: 'Create component library',
    type: String,
  })
  @IsString()
  title!: string;

  @ApiProperty({
    description: 'A brief description of the work item',
    example: 'Design and implement a reusable component library',
    type: String,
  })
  @IsString()
  description!: string;

  @ApiProperty({
    description: 'The priority of the work item',
    example: 'high',
    enum: ['low', 'medium', 'high', 'critical'],
  })
  @IsString()
  priority!: string;

  @ApiProperty({
    description: 'The epic this work item belongs to',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  epicRef!: string;

  @ApiProperty({
    description: 'Acceptance criteria for the work item',
    example: [
      'Component library has 10+ components',
      'All components are documented',
    ],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  acceptanceCriteria!: string[];

  @ApiPropertyOptional({
    description: 'Markdown body content',
    example: 'Detailed work item body in markdown format',
    type: String,
  })
  @IsString()
  @IsOptional()
  body?: string;

  @ApiPropertyOptional({
    description: 'Template-specific metadata',
    example: {
      templateType: 'execution-plan',
      data: { files: ['src/file.ts'], testCases: 'Test case details' },
    },
    nullable: true,
  })
  @IsOptional()
  metadata?: { templateType: string; data: Record<string, unknown> } | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: ['src/components/Button.tsx', 'src/components/Input.tsx'],
    type: [String],
    nullable: true,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  files?: string[] | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Test with valid input\nTest with edge cases\nTest error handling',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  testCases?: string | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Consider performance implications\nHandle edge cases carefully',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  additionalNotes?: string | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Depends on task 1.1\nRequires domain layer completion',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  architectureNotes?: string | null;
}

export class UpdateWorkItemRequestDto {
  @ApiPropertyOptional({
    description: 'The title of the work item',
    example: 'Create component library',
    type: String,
  })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({
    description: 'A brief description of the work item',
    example: 'Design and implement a reusable component library',
    type: String,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'The priority of the work item',
    example: 'high',
    enum: ['low', 'medium', 'high', 'critical'],
  })
  @IsString()
  @IsOptional()
  priority?: string;

  @ApiPropertyOptional({
    description: 'Acceptance criteria for the work item',
    example: [
      'Component library has 10+ components',
      'All components are documented',
    ],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  acceptanceCriteria?: string[];

  @ApiPropertyOptional({
    description: 'Markdown body content',
    example: 'Detailed work item body in markdown format',
    type: String,
  })
  @IsString()
  @IsOptional()
  body?: string;

  @ApiPropertyOptional({
    description: 'Template-specific metadata',
    example: {
      templateType: 'execution-plan',
      data: { files: ['src/file.ts'], testCases: 'Test case details' },
    },
    nullable: true,
  })
  @IsOptional()
  metadata?: { templateType: string; data: Record<string, unknown> } | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: ['src/components/Button.tsx', 'src/components/Input.tsx'],
    type: [String],
    nullable: true,
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  files?: string[] | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Test with valid input\nTest with edge cases\nTest error handling',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  testCases?: string | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Consider performance implications\nHandle edge cases carefully',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  additionalNotes?: string | null;

  @ApiPropertyOptional({
    description: '(Deprecated) Use body and metadata instead',
    deprecated: true,
    example: 'Depends on task 1.1\nRequires domain layer completion',
    type: String,
    nullable: true,
  })
  @IsString()
  @IsOptional()
  architectureNotes?: string | null;
}

// Dependency DTOs

export class CreateDependencyRequestDto {
  @ApiProperty({
    description: 'The ID of the work item that depends on another',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  fromId!: string;

  @ApiProperty({
    description: 'The ID of the work item that is being depended on',
    example: '550e8400-e29b-41d4-a716-446655440001',
    type: String,
  })
  @IsUUID()
  toId!: string;
}

// Sync DTOs

export class PlanSyncRequestDto {
  @ApiProperty({
    description: 'The action to perform during sync',
    example: 'pull',
    enum: ['pull', 'publish'],
  })
  @IsString()
  action!: 'pull' | 'publish';

  @ApiProperty({
    description: 'The remote provider to sync with',
    example: 'gitlab',
    enum: ['gitlab', 'github'],
  })
  @IsString()
  provider!: 'gitlab' | 'github';

  @ApiProperty({
    description: 'The project ID on the remote provider',
    example: '12345',
    type: String,
  })
  @IsString()
  projectId!: string;
}

export class SyncConflictResponseDto {
  @ApiProperty({
    description: 'The ID of the work item that has a conflict',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  workItemId!: string;

  @ApiProperty({
    description: 'The local version of the work item',
    example: 1,
    type: Number,
  })
  @IsNumber()
  localVersion!: number;

  @ApiProperty({
    description: 'The remote version of the work item',
    example: 2,
    type: Number,
  })
  @IsNumber()
  remoteVersion!: number;
}

export class PlanSyncResponseDto {
  @ApiProperty({
    description: 'The result of the sync operation',
    example: 'success',
    enum: ['success', 'conflict'],
  })
  @IsString()
  result!: 'success' | 'conflict';

  @ApiPropertyOptional({
    description: 'Conflicts detected during sync',
    type: [SyncConflictResponseDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SyncConflictResponseDto)
  conflicts?: SyncConflictResponseDto[];
}

export class ResolveConflictRequestDto {
  @ApiProperty({
    description: 'The ID of the entity with a conflict',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  entityId!: string;

  @ApiProperty({
    description: 'The resolution strategy to apply',
    example: 'local',
    enum: ['local', 'remote'],
  })
  @IsString()
  resolution!: 'local' | 'remote';
}

export class ExportPlanRequestDto {
  @ApiProperty({
    description:
      'The base path for exporting the plan (relative to project root)',
    example: 'execution-plans/my-project',
    type: String,
  })
  @IsString()
  basePath!: string;
}

export class ImportPlanRequestDto {
  @ApiProperty({
    description:
      'The base path for importing the plan (relative to project root)',
    example: 'execution-plans/my-project',
    type: String,
  })
  @IsString()
  basePath!: string;
}

// Dependency Graph DTOs

export class DependencyGraphNodeDto {
  @ApiProperty({
    description: 'Work item ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  workItemId!: string;

  @ApiProperty({
    description: 'Work item title',
    example: 'Implement authentication',
    type: String,
  })
  @IsString()
  title!: string;

  @ApiProperty({
    description: 'Work item status',
    example: 'in_progress',
    enum: [
      'draft',
      'ready',
      'in_progress',
      'completed',
      'failed',
      'blocked',
      'cancelled',
    ],
  })
  @IsString()
  status!: string;

  @ApiProperty({
    description: 'Whether this work item is currently blocked by dependencies',
    example: false,
    type: Boolean,
  })
  isBlocked!: boolean;
}

export class DependencyGraphEdgeDto {
  @ApiProperty({
    description: 'Work item that is depended upon (must complete first)',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  fromId!: string;

  @ApiProperty({
    description:
      'Work item that depends on fromId (blocked until fromId completes)',
    example: '550e8400-e29b-41d4-a716-446655440001',
    type: String,
  })
  @IsUUID()
  toId!: string;
}

export class DependencyGraphResponseDto {
  @ApiProperty({
    description: 'Graph nodes representing work items',
    type: [DependencyGraphNodeDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DependencyGraphNodeDto)
  nodes!: DependencyGraphNodeDto[];

  @ApiProperty({
    description: 'Graph edges representing dependencies',
    type: [DependencyGraphEdgeDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DependencyGraphEdgeDto)
  edges!: DependencyGraphEdgeDto[];
}

// Unblocked Items DTOs

export class UnblockedItemsResponseDto {
  @ApiProperty({
    description:
      'Work items that have no incomplete blockers and can be worked on',
    type: [WorkItemResponseDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkItemResponseDto)
  items!: WorkItemResponseDto[];
}

// Blocked Status DTOs

export class BlockedStatusResponseDto {
  @ApiProperty({
    description: 'Whether the work item is blocked by incomplete dependencies',
    example: true,
    type: Boolean,
  })
  isBlocked!: boolean;

  @ApiProperty({
    description: 'Number of incomplete blockers (transitive)',
    example: 2,
    type: Number,
  })
  @IsNumber()
  blockerCount!: number;
}

// Blockers DTOs

export class BlockersResponseDto {
  @ApiProperty({
    description: 'Work items that are blocking this work item (transitive)',
    type: [WorkItemResponseDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkItemResponseDto)
  blockers!: WorkItemResponseDto[];
}

// Aggregated Unblocked Items DTOs (cross-plan)

export class AggregatedUnblockedItemDto {
  @ApiProperty({
    description: 'Unique identifier for the work item',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  id!: string;

  @ApiProperty({
    description: 'The title of the work item',
    example: 'Create component library',
    type: String,
  })
  @IsString()
  title!: string;

  @ApiProperty({
    description: 'The status of the work item',
    example: 'ready',
    enum: [
      'draft',
      'ready',
      'in_progress',
      'completed',
      'failed',
      'blocked',
      'cancelled',
    ],
  })
  @IsString()
  status!: string;

  @ApiProperty({
    description: 'The priority of the work item',
    example: 'high',
    enum: ['low', 'medium', 'high', 'critical'],
  })
  @IsString()
  priority!: string;

  @ApiProperty({
    description: 'The ID of the plan this work item belongs to',
    example: '550e8400-e29b-41d4-a716-446655440001',
    type: String,
  })
  @IsUUID()
  planId!: string;

  @ApiProperty({
    description: 'The name of the plan this work item belongs to',
    example: 'Website Redesign Project',
    type: String,
  })
  @IsString()
  planName!: string;
}

export class AggregatedUnblockedItemsResponseDto {
  @ApiProperty({
    description:
      'Unblocked work items across all plans, sorted by priority (critical first)',
    type: [AggregatedUnblockedItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AggregatedUnblockedItemDto)
  workItems!: AggregatedUnblockedItemDto[];
}

// Activity Event DTOs

export class ActivityEventResponseDto {
  @ApiProperty({
    description: 'Unique identifier for the activity event',
    example: '550e8400-e29b-41d4-a716-446655440000',
    type: String,
  })
  @IsUUID()
  id!: string;

  @ApiProperty({
    description: 'The ID of the work item that changed',
    example: '550e8400-e29b-41d4-a716-446655440001',
    type: String,
  })
  @IsUUID()
  workItemId!: string;

  @ApiProperty({
    description: 'The title of the work item that changed',
    example: 'Create component library',
    type: String,
  })
  @IsString()
  workItemTitle!: string;

  @ApiProperty({
    description: 'The ID of the plan the work item belongs to',
    example: '550e8400-e29b-41d4-a716-446655440002',
    type: String,
  })
  @IsUUID()
  planId!: string;

  @ApiProperty({
    description: 'The name of the plan the work item belongs to',
    example: 'Website Redesign Project',
    type: String,
  })
  @IsString()
  planName!: string;

  @ApiProperty({
    description: 'The previous status of the work item',
    example: 'draft',
    enum: [
      'draft',
      'ready',
      'in_progress',
      'completed',
      'failed',
      'blocked',
      'cancelled',
    ],
  })
  @IsString()
  oldStatus!: string;

  @ApiProperty({
    description: 'The new status of the work item',
    example: 'in_progress',
    enum: [
      'draft',
      'ready',
      'in_progress',
      'completed',
      'failed',
      'blocked',
      'cancelled',
    ],
  })
  @IsString()
  newStatus!: string;

  @ApiProperty({
    description: 'Timestamp when the status change occurred (ISO 8601)',
    example: '2023-01-01T00:00:00.000Z',
    type: String,
  })
  @IsDateString()
  timestamp!: string;
}

export class ActivityResponseDto {
  @ApiProperty({
    description:
      'Recent work item status change events, sorted by timestamp descending',
    type: [ActivityEventResponseDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ActivityEventResponseDto)
  events!: ActivityEventResponseDto[];
}
