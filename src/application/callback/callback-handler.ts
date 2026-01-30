import type { Callback } from '../../domain/callback/callback.entity.js';
import type { Identity } from '../../domain/identity/identity.aggregate.js';
import type { Task } from '../../domain/task/task.aggregate.js';

export interface CallbackExecutionContext {
  task: Task;
  identity: Identity;
  result: string | undefined;
  error: string | undefined;
  status: 'completed' | 'failed';
  chainPath: string[];
}

export interface CallbackHandlerResult {
  success: boolean;
  callbackId: string;
  callbackType: string;
  message: string;
  createdTaskId?: string;
}

export interface CallbackHandler {
  canHandle(callback: Callback): boolean;
  handle(
    callback: Callback,
    context: CallbackExecutionContext,
  ): Promise<CallbackHandlerResult>;
}
