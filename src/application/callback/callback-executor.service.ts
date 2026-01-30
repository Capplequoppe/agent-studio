import type { Identity } from '../../domain/identity/identity.aggregate.js';
import type { Task } from '../../domain/task/task.aggregate.js';
import type { CallbackHandlerResult } from './callback-handler.js';

export interface CallbackExecutionContext {
  task: Task;
  identity: Identity;
  result: string | undefined;
  error: string | undefined;
  status: 'completed' | 'failed';
  chainPath: string[];
}

export interface CallbackExecutionResult {
  results: CallbackHandlerResult[];
  totalCallbacks: number;
  successCount: number;
  failureCount: number;
}

export interface CallbackExecutorService {
  executeCallbacks(
    context: CallbackExecutionContext,
  ): Promise<CallbackExecutionResult>;
}
