import { describe, expect, it } from 'vitest';
import type { RemotePlanProvider } from '../../../application/planning/remote-plan-provider.js';
import type { RemoteProviderType } from '../../../domain/planning/value-objects/remote-ref.js';
import { RemoteProviderRegistry } from './remote-provider-registry.js';

function createMockProvider(
  providerType: RemoteProviderType,
): RemotePlanProvider {
  return {
    providerType,
    publishPlan: async () => ({ ok: true, value: {} }) as never,
    pullPlan: async () => ({ ok: true, value: {} }) as never,
    publishEpic: async () => ({ ok: true, value: {} }) as never,
    pullEpic: async () => ({ ok: true, value: {} }) as never,
    publishWorkItem: async () => ({ ok: true, value: {} }) as never,
    pullWorkItem: async () => ({ ok: true, value: {} }) as never,
    updateWorkItemStatus: async () => ({ ok: true, value: undefined }) as never,
  };
}

describe('RemoteProviderRegistry', () => {
  it('should register and retrieve a provider', () => {
    const registry = new RemoteProviderRegistry();
    const provider = createMockProvider('gitlab');

    registry.register(provider);

    const retrieved = registry.getProvider('gitlab');
    expect(retrieved).toBe(provider);
  });

  it('should return null for unregistered provider', () => {
    const registry = new RemoteProviderRegistry();

    const retrieved = registry.getProvider('gitlab');
    expect(retrieved).toBeNull();
  });

  it('should list available providers', () => {
    const registry = new RemoteProviderRegistry();
    const gitlabProvider = createMockProvider('gitlab');
    const githubProvider = createMockProvider('github');

    registry.register(gitlabProvider);
    registry.register(githubProvider);

    const available = registry.getAvailableProviders();
    expect(available).toContain('gitlab');
    expect(available).toContain('github');
    expect(available).toHaveLength(2);
  });

  it('should check provider availability', () => {
    const registry = new RemoteProviderRegistry();
    const provider = createMockProvider('github');

    expect(registry.hasProvider('github')).toBe(false);

    registry.register(provider);

    expect(registry.hasProvider('github')).toBe(true);
    expect(registry.hasProvider('gitlab')).toBe(false);
  });

  it('should replace existing provider when re-registered', () => {
    const registry = new RemoteProviderRegistry();
    const provider1 = createMockProvider('gitlab');
    const provider2 = createMockProvider('gitlab');

    registry.register(provider1);
    registry.register(provider2);

    const retrieved = registry.getProvider('gitlab');
    expect(retrieved).toBe(provider2);
    expect(registry.getAvailableProviders()).toHaveLength(1);
  });

  it('should return empty array when no providers registered', () => {
    const registry = new RemoteProviderRegistry();

    expect(registry.getAvailableProviders()).toEqual([]);
  });
});
