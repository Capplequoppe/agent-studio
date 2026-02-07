import type { EpicId } from '../value-objects/epic-id.js';
import type { PlanId } from '../value-objects/plan-id.js';

export class EpicCompletedEvent {
  static readonly eventName = 'planning.epic.completed';

  constructor(
    public readonly planId: PlanId,
    public readonly epicId: EpicId,
  ) {}
}
