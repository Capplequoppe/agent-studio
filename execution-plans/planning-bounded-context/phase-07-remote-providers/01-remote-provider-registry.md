# Task 7.1: RemoteProviderRegistry

## Title

Create RemoteProviderRegistry for managing remote providers

## Description

Implement a registry that holds all available `RemotePlanProvider` implementations and returns the correct one based on `RemoteProviderType`.

## Files

- `src/infrastructure/planning/remote/remote-provider-registry.ts`
- `src/infrastructure/planning/remote/remote-provider-registry.test.ts`

## Acceptance Criteria

- [ ] Injectable NestJS service
- [ ] `register(provider: RemotePlanProvider)`: Register a provider
- [ ] `getProvider(type: RemoteProviderType): RemotePlanProvider | null`: Get provider by type
- [ ] `hasProvider(type: RemoteProviderType): boolean`: Check availability
- [ ] `getAvailableProviders(): RemoteProviderType[]`: List registered provider types
- [ ] Tests verify registration, lookup, and missing provider handling

## Test Cases

```typescript
describe('RemoteProviderRegistry', () => {
  it('should register and retrieve provider')
  it('should return null for unregistered provider')
  it('should list available providers')
  it('should check provider availability')
})
```

## DDD / Clean Architecture / SOLID

- **Registry Pattern**: Dynamic provider lookup
- **OCP**: New providers added without modifying registry
- **DIP**: Works with RemotePlanProvider abstraction
