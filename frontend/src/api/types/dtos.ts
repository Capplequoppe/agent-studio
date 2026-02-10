/**
 * API DTOs - Match backend responses exactly
 * DO NOT modify these types based on frontend needs
 * If backend changes, update these DTOs and transformation layer
 */

export interface PlanResponseDto {
  id: string;
  title: string;
  description?: string;
  status: 'active' | 'completed' | 'archived';
  remoteRef?: string | null;
  createdAt: string; // ISO 8601 string from backend
  updatedAt: string;
  version: number;
}

export interface EpicResponseDto {
  id: string;
  planId: string;
  title: string;
  description?: string;
  order: number;
  parentEpicId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkItemResponseDto {
  id: string;
  planId: string;
  epicId?: string;
  title: string;
  status:
    | 'draft'
    | 'ready'
    | 'in_progress'
    | 'blocked'
    | 'completed'
    | 'failed'
    | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'critical';
  body: string;
  acceptanceCriteria: string[];
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface DependencyResponseDto {
  fromId: string;
  toId: string;
}

export interface CreatePlanRequestDto {
  title: string;
  description?: string;
}

export interface UpdatePlanRequestDto {
  title?: string;
  description?: string;
  status?: 'active' | 'completed' | 'archived';
  remoteRef?: string | null;
}

export interface CreateEpicRequestDto {
  title: string;
  description?: string;
  order?: number;
  parentEpicId?: string;
}

export interface UpdateEpicRequestDto {
  title?: string;
  description?: string;
  order?: number;
  parentEpicId?: string;
}

export interface CreateWorkItemRequestDto {
  title: string;
  epicId?: string;
  status?:
    | 'draft'
    | 'ready'
    | 'in_progress'
    | 'blocked'
    | 'completed'
    | 'failed'
    | 'cancelled';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  body: string;
  acceptanceCriteria?: string[];
  metadata?: Record<string, unknown>;
}

export interface UpdateWorkItemRequestDto {
  title?: string;
  epicId?: string;
  status?:
    | 'draft'
    | 'ready'
    | 'in_progress'
    | 'blocked'
    | 'completed'
    | 'failed'
    | 'cancelled';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  body?: string;
  acceptanceCriteria?: string[];
  metadata?: Record<string, unknown>;
}

export interface CreateDependencyRequestDto {
  fromId: string;
  toId: string;
}
