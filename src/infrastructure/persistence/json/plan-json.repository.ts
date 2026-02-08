import type { Plan } from '../../../domain/planning/plan.aggregate.js';
import type { PlanRepository } from '../../../domain/planning/plan.repository.js';
import type { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import type { TaskRef } from '../../../domain/planning/value-objects/task-ref.js';
import { isOk } from '../../../domain/shared/result.js';
import {
  ConcurrentModificationError,
  MappingError,
} from '../errors/persistence-errors.js';
import { BaseJsonRepository } from './base-json.repository.js';
import type { PlanDto } from './dtos/plan.dto.js';
import { dtoToPlan, planToDto } from './mappers/plan.mapper.js';

export class PlanJsonRepository
  extends BaseJsonRepository<PlanDto>
  implements PlanRepository
{
  constructor(basePath: string) {
    super(basePath, 'plans.json');
  }

  async findById(id: PlanId): Promise<Plan | null> {
    const dto = await this.findEntityById(id.value);
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  async findAll(): Promise<Plan[]> {
    const dtos = await this.getAllEntities();
    return this.toDomainList(dtos);
  }

  async save(plan: Plan): Promise<void> {
    const existing = await this.findEntityById(plan.id.value);

    if (existing !== null && existing.version !== plan.version - 1) {
      throw new ConcurrentModificationError(
        'Plan',
        plan.id.value,
        plan.version - 1,
        existing.version,
      );
    }

    const dto = planToDto(plan);
    await this.saveEntity(dto);
  }

  async delete(id: PlanId): Promise<void> {
    await this.deleteEntity(id.value);
  }

  async findByWorkItemTaskRef(taskRef: TaskRef): Promise<Plan | null> {
    const dto = await this.findEntityByPredicate((plan) =>
      plan.workItems.some((wi) => wi.taskRef === taskRef.value),
    );
    if (dto === null) {
      return null;
    }
    return this.toDomain(dto);
  }

  private async toDomain(dto: PlanDto): Promise<Plan> {
    const result = dtoToPlan(dto);
    if (!isOk(result)) {
      throw new MappingError('Plan', result.error.message, result.error);
    }
    return result.value;
  }

  private async toDomainList(dtos: PlanDto[]): Promise<Plan[]> {
    const plans: Plan[] = [];
    for (const dto of dtos) {
      plans.push(await this.toDomain(dto));
    }
    return plans;
  }
}
