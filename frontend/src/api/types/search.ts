/**
 * Search DTOs and Domain Models
 */

// API Response DTO
export interface SearchResponseDto {
  plans: SearchPlanResultDto[];
  epics: SearchEpicResultDto[];
  workItems: SearchWorkItemResultDto[];
}

export interface SearchPlanResultDto {
  id: string;
  type: 'plan';
  title: string;
  description: string;
}

export interface SearchEpicResultDto {
  id: string;
  type: 'epic';
  title: string;
  description: string;
  planId: string;
  planName: string;
}

export interface SearchWorkItemResultDto {
  id: string;
  type: 'work_item';
  title: string;
  description: string;
  planId: string;
  planName: string;
}

// Domain Models (same as DTOs for search - no date transformations needed)
export type SearchResult =
  | SearchPlanResult
  | SearchEpicResult
  | SearchWorkItemResult;

export interface SearchPlanResult {
  id: string;
  type: 'plan';
  title: string;
  description: string;
}

export interface SearchEpicResult {
  id: string;
  type: 'epic';
  title: string;
  description: string;
  planId: string;
  planName: string;
}

export interface SearchWorkItemResult {
  id: string;
  type: 'work_item';
  title: string;
  description: string;
  planId: string;
  planName: string;
}

export interface SearchResults {
  plans: SearchPlanResult[];
  epics: SearchEpicResult[];
  workItems: SearchWorkItemResult[];
}
