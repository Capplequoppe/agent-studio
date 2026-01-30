import type { IdentityId } from '../identity/value-objects/identity-id.js';
import type { SessionId } from '../session/value-objects/session-id.js';
import type { Task } from './task.aggregate.js';
import type { TaskId } from './value-objects/task-id.js';
import type { TaskStatusType } from './value-objects/task-status.js';

export interface TaskRepository {
  findById(id: TaskId): Promise<Task | null>;
  findByIdentityId(identityId: IdentityId): Promise<Task[]>;
  findByStatus(status: TaskStatusType): Promise<Task[]>;
  findByIdentityIdAndStatus(
    identityId: IdentityId,
    status: TaskStatusType,
  ): Promise<Task[]>;
  /**
   * Find a task by its associated session reference.
   * Returns the task that is linked to the given session, or null if not found.
   */
  findBySessionRef(sessionId: SessionId): Promise<Task | null>;
  findAll(): Promise<Task[]>;
  save(task: Task): Promise<void>;
  delete(id: TaskId): Promise<void>;
}
