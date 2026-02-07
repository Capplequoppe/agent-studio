import type { PlanId } from '../value-objects/plan-id.js';
import type { RemoteProviderType } from '../value-objects/remote-ref.js';

export class PlanSyncedEvent {
  static readonly eventName = 'planning.plan.synced';

  constructor(
    public readonly planId: PlanId,
    public readonly provider: RemoteProviderType,
  ) {}
}
