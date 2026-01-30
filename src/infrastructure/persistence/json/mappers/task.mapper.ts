import type { Callback } from '../../../../domain/callback/callback.entity.js';
import { CallbackMergeStrategy } from '../../../../domain/callback/value-objects/callback-merge-strategy.js';
import { IdentityId } from '../../../../domain/identity/value-objects/identity-id.js';
import { SessionId } from '../../../../domain/session/value-objects/session-id.js';
import type { DomainError } from '../../../../domain/shared/errors/domain-errors.js';
import { isOk, ok, type Result } from '../../../../domain/shared/result.js';
import { Name } from '../../../../domain/shared/value-objects/name.js';
import { PromptContent } from '../../../../domain/shared/value-objects/prompt-content.js';
import {
  Task,
  type TaskProps,
} from '../../../../domain/task/task.aggregate.js';
import { TaskId } from '../../../../domain/task/value-objects/task-id.js';
import { TaskPriority } from '../../../../domain/task/value-objects/task-priority.js';
import { TaskResultFormat } from '../../../../domain/task/value-objects/task-result-format.js';
import { TaskStatus } from '../../../../domain/task/value-objects/task-status.js';
import type { MappingError } from '../../errors/persistence-errors.js';
import type { TaskDto } from '../dtos/task.dto.js';
import { callbacksToDto, dtoToCallbacks } from './callback.mapper.js';

export function taskToDto(task: Task): TaskDto {
  return {
    id: task.id.value,
    title: task.title.value,
    prompt: task.prompt.value,
    status: task.status.value,
    priority: task.priority.value,
    resultFormat: task.resultFormat.value,
    identityRef: task.identityRef.value,
    sessionRef: task.sessionRef?.value ?? null,
    result: task.result ?? null,
    error: task.error ?? null,
    createdAt: task.createdAt.toISOString(),
    startedAt: task.startedAt?.toISOString() ?? null,
    completedAt: task.completedAt?.toISOString() ?? null,
    callbacks: callbacksToDto(task.callbacks),
    callbackMergeStrategy: task.callbackMergeStrategy?.value ?? null,
    sourceTaskId: task.sourceTaskId?.value ?? null,
    chainDepth: task.chainDepth,
  };
}

export function dtoToTask(
  dto: TaskDto,
): Result<Task, DomainError | MappingError> {
  const idResult = TaskId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const titleResult = Name.create(dto.title, 'title');
  if (!isOk(titleResult)) return titleResult;

  const promptResult = PromptContent.create(dto.prompt, 'prompt');
  if (!isOk(promptResult)) return promptResult;

  const statusResult = TaskStatus.create(dto.status);
  if (!isOk(statusResult)) return statusResult;

  const priorityResult = TaskPriority.create(dto.priority);
  if (!isOk(priorityResult)) return priorityResult;

  // Handle backwards compatibility - default to 'text' if not present
  const resultFormatResult = dto.resultFormat
    ? TaskResultFormat.create(dto.resultFormat)
    : ok(TaskResultFormat.default());
  if (!isOk(resultFormatResult)) return resultFormatResult;

  const identityRefResult = IdentityId.create(dto.identityRef);
  if (!isOk(identityRefResult)) return identityRefResult;

  const sessionRef =
    dto.sessionRef !== null ? SessionId.fromString(dto.sessionRef) : undefined;

  // Handle backwards compatibility - callbacks might not exist in older data
  let callbacks: Callback[] = [];
  if (dto.callbacks && dto.callbacks.length > 0) {
    const callbacksResult = dtoToCallbacks(dto.callbacks);
    if (!isOk(callbacksResult)) return callbacksResult;
    callbacks = callbacksResult.value;
  }

  // Handle backwards compatibility - callbackMergeStrategy might not exist
  let callbackMergeStrategy: CallbackMergeStrategy | undefined;
  if (dto.callbackMergeStrategy) {
    const mergeStrategyResult = CallbackMergeStrategy.create(
      dto.callbackMergeStrategy,
    );
    if (!isOk(mergeStrategyResult)) return mergeStrategyResult;
    callbackMergeStrategy = mergeStrategyResult.value;
  }

  // Handle backwards compatibility - sourceTaskId might not exist
  let sourceTaskId: TaskId | undefined;
  if (dto.sourceTaskId) {
    const sourceTaskIdResult = TaskId.create(dto.sourceTaskId);
    if (!isOk(sourceTaskIdResult)) return sourceTaskIdResult;
    sourceTaskId = sourceTaskIdResult.value;
  }

  const props: TaskProps = {
    id: idResult.value,
    title: titleResult.value,
    prompt: promptResult.value,
    status: statusResult.value,
    priority: priorityResult.value,
    resultFormat: resultFormatResult.value,
    identityRef: identityRefResult.value,
    sessionRef,
    result: dto.result ?? undefined,
    error: dto.error ?? undefined,
    createdAt: new Date(dto.createdAt),
    startedAt: dto.startedAt ? new Date(dto.startedAt) : undefined,
    completedAt: dto.completedAt ? new Date(dto.completedAt) : undefined,
    callbacks,
    callbackMergeStrategy,
    sourceTaskId,
    chainDepth: dto.chainDepth ?? 0,
  };

  return Task.create(props);
}

export function tasksToDto(tasks: readonly Task[]): TaskDto[] {
  return tasks.map(taskToDto);
}

export function dtoToTasks(
  dtos: TaskDto[],
): Result<Task[], DomainError | MappingError> {
  const tasks: Task[] = [];
  for (const dto of dtos) {
    const result = dtoToTask(dto);
    if (!isOk(result)) {
      return result;
    }
    tasks.push(result.value);
  }
  return ok(tasks);
}
