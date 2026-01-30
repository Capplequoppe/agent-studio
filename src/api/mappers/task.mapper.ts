import type { Task } from '../../domain/task/task.aggregate.js';
import type { TaskResponseDto } from '../dto/task.dto.js';
import { callbacksToResponseDto } from './callback.mapper.js';

export function taskToResponseDto(task: Task): TaskResponseDto {
  const dto: TaskResponseDto = {
    id: task.id.value,
    title: task.title.value,
    prompt: task.prompt.value,
    status: task.status.value,
    priority: task.priority.value,
    resultFormat: task.resultFormat.value,
    identityRef: task.identityRef.value,
    createdAt: task.createdAt.toISOString(),
    callbacks: callbacksToResponseDto(task.callbacks),
    chainDepth: task.chainDepth,
  };

  if (task.sessionRef) {
    dto.sessionRef = task.sessionRef.value;
  }
  if (task.result) {
    dto.result = task.result;
  }
  if (task.error) {
    dto.error = task.error;
  }
  if (task.startedAt) {
    dto.startedAt = task.startedAt.toISOString();
  }
  if (task.completedAt) {
    dto.completedAt = task.completedAt.toISOString();
  }
  if (task.callbackMergeStrategy) {
    dto.callbackMergeStrategy = task.callbackMergeStrategy.value;
  }
  if (task.sourceTaskId) {
    dto.sourceTaskId = task.sourceTaskId.value;
  }

  return dto;
}
