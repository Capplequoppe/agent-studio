import type { IdentityId } from '../../../domain/identity/value-objects/identity-id.js';
import type { SessionId } from '../../../domain/session/value-objects/session-id.js';
import { isOk } from '../../../domain/shared/result.js';
import type { Task } from '../../../domain/task/task.aggregate.js';
import type { TaskRepository } from '../../../domain/task/task.repository.js';
import type { TaskId } from '../../../domain/task/value-objects/task-id.js';
import type { TaskStatusType } from '../../../domain/task/value-objects/task-status.js';
import { MappingError } from '../errors/persistence-errors.js';
import { BaseJsonRepository } from './base-json.repository.js';
import type { TaskDto } from './dtos/task.dto.js';
import { dtoToTask, taskToDto } from './mappers/task.mapper.js';

export class TaskJsonRepository
  extends BaseJsonRepository<TaskDto>
  implements TaskRepository
{
  constructor(basePath: string) {
    super(basePath, 'tasks.json');
  }

  async findById(id: TaskId): Promise<Task | null> {
    const dto = await this.findEntityById(id.value);
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async findByIdentityId(identityId: IdentityId): Promise<Task[]> {
    const allDtos = await this.getAllEntities();
    const filtered = allDtos.filter(
      (dto) => dto.identityRef === identityId.value,
    );
    return this.toDomainList(filtered);
  }

  async findByStatus(status: TaskStatusType): Promise<Task[]> {
    const allDtos = await this.getAllEntities();
    const filtered = allDtos.filter((dto) => dto.status === status);
    return this.toDomainList(filtered);
  }

  async findByIdentityIdAndStatus(
    identityId: IdentityId,
    status: TaskStatusType,
  ): Promise<Task[]> {
    const allDtos = await this.getAllEntities();
    const filtered = allDtos.filter(
      (dto) => dto.identityRef === identityId.value && dto.status === status,
    );
    return this.toDomainList(filtered);
  }

  async findBySessionRef(sessionId: SessionId): Promise<Task | null> {
    const dto = await this.findEntityByPredicate(
      (d) => d.sessionRef === sessionId.value,
    );
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async save(task: Task): Promise<void> {
    const dto = taskToDto(task);
    await this.saveEntity(dto);
  }

  async delete(id: TaskId): Promise<void> {
    await this.deleteEntity(id.value);
  }

  async findAll(): Promise<Task[]> {
    const dtos = await this.getAllEntities();
    return this.toDomainList(dtos);
  }

  private async toDomain(dto: TaskDto): Promise<Task> {
    const result = dtoToTask(dto);
    if (!isOk(result)) {
      throw new MappingError('Task', result.error.message, result.error);
    }
    return result.value;
  }

  private async toDomainList(dtos: TaskDto[]): Promise<Task[]> {
    const tasks: Task[] = [];
    for (const dto of dtos) {
      tasks.push(await this.toDomain(dto));
    }
    return tasks;
  }
}
