import { Injectable } from '@nestjs/common';
import type { RemotePlanProvider } from '../../../application/planning/remote-plan-provider.js';
import type { RemoteProviderType } from '../../../domain/planning/value-objects/remote-ref.js';

@Injectable()
export class RemoteProviderRegistry {
  private readonly providers = new Map<
    RemoteProviderType,
    RemotePlanProvider
  >();

  register(provider: RemotePlanProvider): void {
    this.providers.set(provider.providerType, provider);
  }

  getProvider(type: RemoteProviderType): RemotePlanProvider | null {
    return this.providers.get(type) ?? null;
  }

  hasProvider(type: RemoteProviderType): boolean {
    return this.providers.has(type);
  }

  getAvailableProviders(): RemoteProviderType[] {
    return [...this.providers.keys()];
  }
}
