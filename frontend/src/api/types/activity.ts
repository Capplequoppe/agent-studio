import type { WorkItemStatus } from './models';

/**
 * Activity Event Domain Model
 *
 * Represents a work item status change event in the activity timeline.
 *
 * Follows DDD:
 * - Represents domain event (work item status changed)
 * - Immutable record of historical event
 */
export interface ActivityEvent {
  id: string;
  workItemId: string;
  workItemTitle: string;
  planId: string;
  planName: string;
  oldStatus: WorkItemStatus;
  newStatus: WorkItemStatus;
  timestamp: Date;
}

/**
 * Activity Response DTO from backend
 */
export interface ActivityEventDto {
  id: string;
  workItemId: string;
  workItemTitle: string;
  planId: string;
  planName: string;
  oldStatus: WorkItemStatus;
  newStatus: WorkItemStatus;
  timestamp: string; // ISO 8601
  userId?: string; // Optional user tracking
}

/**
 * Activity Response wrapper from backend
 */
export interface ActivityResponseDto {
  events: ActivityEventDto[];
}
