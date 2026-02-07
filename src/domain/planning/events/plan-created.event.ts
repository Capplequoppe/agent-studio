import type { PlanId } from '../value-objects/plan-id.js';

export class PlanCreatedEvent {
  static readonly eventName = 'planning.plan.created';

  constructor(public readonly planId: PlanId) {}
}
