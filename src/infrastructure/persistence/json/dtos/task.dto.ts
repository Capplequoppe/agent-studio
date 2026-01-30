import type { CallbackDto } from './callback.dto.js';

export interface TaskDto {
  id: string;
  title: string;
  prompt: string;
  status: string;
  priority: number;
  resultFormat: string;
  identityRef: string;
  sessionRef: string | null;
  result: string | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  callbacks: CallbackDto[];
  callbackMergeStrategy: string | null;
  sourceTaskId: string | null;
  chainDepth: number;
}
