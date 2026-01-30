import type { Callback } from '../callback/callback.entity.js';
import type { CallbackMergeStrategy } from '../callback/value-objects/callback-merge-strategy.js';
import type { IdentityId } from '../identity/value-objects/identity-id.js';
import type { DomainError } from '../shared/errors/domain-errors.js';
import { ok, type Result } from '../shared/result.js';
import { Name } from '../shared/value-objects/name.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import { Task, type TaskProps } from './task.aggregate.js';
import { TaskId } from './value-objects/task-id.js';
import { TaskPriority } from './value-objects/task-priority.js';
import { TaskResultFormat } from './value-objects/task-result-format.js';
import { TaskStatus } from './value-objects/task-status.js';

export interface CreateTaskInput {
  id?: string;
  title: string;
  prompt: string;
  priority?: number;
  resultFormat?: string;
  identityRef: IdentityId;
  callbacks?: Callback[];
  callbackMergeStrategy?: CallbackMergeStrategy;
  sourceTaskId?: TaskId;
  chainDepth?: number;
}

export function createTask(input: CreateTaskInput): Result<Task, DomainError> {
  const idResult = input.id ? TaskId.create(input.id) : ok(TaskId.generate());
  if (!idResult.ok) return idResult;

  const titleResult = Name.create(input.title, 'title');
  if (!titleResult.ok) return titleResult;

  const promptResult = PromptContent.create(input.prompt, 'prompt');
  if (!promptResult.ok) return promptResult;

  const priorityResult =
    input.priority !== undefined
      ? TaskPriority.create(input.priority)
      : ok(TaskPriority.default());
  if (!priorityResult.ok) return priorityResult;

  const resultFormatResult =
    input.resultFormat !== undefined
      ? TaskResultFormat.create(input.resultFormat)
      : ok(TaskResultFormat.default());
  if (!resultFormatResult.ok) return resultFormatResult;

  const props: TaskProps = {
    id: idResult.value,
    title: titleResult.value,
    prompt: promptResult.value,
    status: TaskStatus.pending(),
    priority: priorityResult.value,
    resultFormat: resultFormatResult.value,
    identityRef: input.identityRef,
    sessionRef: undefined,
    result: undefined,
    error: undefined,
    createdAt: new Date(),
    startedAt: undefined,
    completedAt: undefined,
    callbacks: input.callbacks,
    callbackMergeStrategy: input.callbackMergeStrategy,
    sourceTaskId: input.sourceTaskId,
    chainDepth: input.chainDepth ?? 0,
  };

  return Task.create(props);
}

export function reconstituteTask(props: TaskProps): Result<Task, DomainError> {
  return Task.create(props);
}
