export interface SyncMetadataDto {
  lastSyncedAt: string | null;
  lastModifiedLocally: string | null;
  lastModifiedRemotely: string | null;
  remoteEtag: string | null;
}

export interface RemoteRefDto {
  provider: string;
  projectId: string;
  remoteId: string;
  url: string | null;
}

export interface DependencyDto {
  fromId: string;
  toId: string;
}

export interface EpicDto {
  id: string;
  title: string;
  description: string;
  status: string;
  order: number;
  parentEpicRef: string | null;
  remoteRef: RemoteRefDto | null;
  syncMetadata: SyncMetadataDto;
  createdAt: string;
  updatedAt: string;
}

export interface WorkItemDto {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  epicRef: string;
  taskRef: string | null;
  remoteRef: RemoteRefDto | null;
  syncMetadata: SyncMetadataDto;
  acceptanceCriteria: string[];

  // NEW fields (v2 format)
  body?: string;
  metadata?: {
    templateType: string;
    data: Record<string, unknown>;
  };

  // Legacy fields (kept for backward compatibility)
  files: string[] | null;
  testCases: string | null;
  additionalNotes: string | null;
  architectureNotes: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface PlanDto {
  id: string;
  title: string;
  description: string;
  epics: EpicDto[];
  workItems: WorkItemDto[];
  dependencies: DependencyDto[];
  remoteRef: RemoteRefDto | null;
  syncMetadata: SyncMetadataDto;
  createdAt: string;
  updatedAt: string;
  version: number;
}
