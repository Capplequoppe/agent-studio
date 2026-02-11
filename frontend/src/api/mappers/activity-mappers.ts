import type { ActivityEventDto } from '../schemas/plan-schemas';
import { WorkItemStatus } from '../types';
import type { ActivityEvent } from '../types/activity';

/**
 * Map string status to WorkItemStatus enum
 */
function mapStatus(status: string): WorkItemStatus {
  const statusMap: Record<string, WorkItemStatus> = {
    draft: WorkItemStatus.Draft,
    ready: WorkItemStatus.Ready,
    in_progress: WorkItemStatus.InProgress,
    blocked: WorkItemStatus.Blocked,
    completed: WorkItemStatus.Completed,
    failed: WorkItemStatus.Failed,
    cancelled: WorkItemStatus.Cancelled,
  };
  return statusMap[status] ?? WorkItemStatus.Draft;
}

/**
 * Mapper: DTO → Domain Model
 * Transforms ActivityEventDto to ActivityEvent
 *
 * Follows Clean Architecture:
 * - Anti-Corruption Layer between API and Domain
 * - Isolates domain from infrastructure changes
 *
 * @param dto ActivityEventDto from API
 * @returns ActivityEvent domain model
 */
export function toActivityEvent(dto: ActivityEventDto): ActivityEvent {
  return {
    id: dto.id,
    workItemId: dto.workItemId,
    workItemTitle: dto.workItemTitle,
    planId: dto.planId,
    planName: dto.planName,
    oldStatus: mapStatus(dto.oldStatus),
    newStatus: mapStatus(dto.newStatus),
    timestamp: new Date(dto.timestamp), // Transform ISO string to Date
  };
}

/**
 * Batch transform DTOs to Domain Models
 *
 * @param dtos Array of ActivityEventDto from API
 * @returns Array of ActivityEvent domain models
 */
export function toActivityEvents(dtos: ActivityEventDto[]): ActivityEvent[] {
  return dtos.map(toActivityEvent);
}
