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
import { EpicStatus } from '../../domain/planning/value-objects/epic-status.js';
import { WorkItemPriority } from '../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../domain/planning/value-objects/work-item-status.js';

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
    enum: EpicStatus,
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
    enum: WorkItemPriority,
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
    enum: WorkItemPriority,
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
}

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
    enum: WorkItemStatus,
  })
  @IsString()
  status!: string;

  @ApiProperty({
    description: 'The priority of the work item',
    example: 'high',
    enum: WorkItemPriority,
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

// Sync DTOs

export class PlanSyncRequestDto {
  @ApiProperty({
    description: 'The action to perform during sync',
    example: 'pull',
    enum: ['pull', 'publish'],
  })
  @IsString()
  action!: 'pull' | 'publish';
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
