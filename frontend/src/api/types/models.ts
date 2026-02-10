/**
 * Domain Models - Optimized for frontend needs
 * Can differ from API DTOs (e.g., Date objects instead of strings)
 * Transformation layer handles conversion
 */

export interface Plan {
  id: string;
  title: string;
  description?: string;
  status: PlanStatus;
  remoteRef?: string | null; // Remote reference (format: "provider:projectId")
  createdAt: Date; // Transformed from ISO string
  updatedAt: Date;
  version: number;
  // Optional statistics (may be populated by separate API calls or future backend enhancement)
  epicCount?: number;
  workItemCount?: number;
  completedWorkItemCount?: number;
}

export enum PlanStatus {
  Active = 'active',
  Completed = 'completed',
  Archived = 'archived',
}

export interface Epic {
  id: string;
  planId: string;
  title: string;
  description?: string;
  order: number;
  parentEpicId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface WorkItem {
  id: string;
  planId: string;
  epicId?: string;
  title: string;
  status: WorkItemStatus;
  priority: WorkItemPriority;
  body: string;
  acceptanceCriteria: readonly string[]; // readonly for immutability
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export enum WorkItemStatus {
  Draft = 'draft',
  Ready = 'ready',
  InProgress = 'in_progress',
  Blocked = 'blocked',
  Completed = 'completed',
  Failed = 'failed',
  Cancelled = 'cancelled',
}

export enum WorkItemPriority {
  Low = 'low',
  Medium = 'medium',
  High = 'high',
  Critical = 'critical',
}

export interface Dependency {
  fromId: string;
  toId: string;
}

/**
 * Helper types for forms
 */
export type CreatePlanInput = Pick<Plan, 'title'> &
  Partial<Pick<Plan, 'description'>>;

export type UpdatePlanInput = Partial<
  Pick<Plan, 'title' | 'description' | 'status' | 'remoteRef'>
>;

export type CreateEpicInput = Pick<Epic, 'title'> &
  Partial<Pick<Epic, 'description' | 'order' | 'parentEpicId'>>;

export type UpdateEpicInput = Partial<
  Pick<Epic, 'title' | 'description' | 'order' | 'parentEpicId'>
>;

export type CreateWorkItemInput = Pick<WorkItem, 'title' | 'body'> &
  Partial<
    Pick<
      WorkItem,
      'epicId' | 'status' | 'priority' | 'acceptanceCriteria' | 'metadata'
    >
  >;

export type UpdateWorkItemInput = Partial<
  Pick<
    WorkItem,
    | 'title'
    | 'epicId'
    | 'status'
    | 'priority'
    | 'body'
    | 'acceptanceCriteria'
    | 'metadata'
  >
>;
