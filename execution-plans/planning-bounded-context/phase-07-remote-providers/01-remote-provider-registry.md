# Task 7.1: RemoteProviderRegistry

## Title

Create RemoteProviderRegistry for managing remote providers

## Description

Implement a registry that holds all available `RemotePlanProvider` implementations and returns the correct one based on `RemoteProviderType`.

## Files

- `src/infrastructure/planning/remote/remote-provider-registry.ts`
- `src/infrastructure/planning/remote/remote-provider-registry.test.ts`

## Acceptance Criteria

- [x] Injectable NestJS service
- [x] `register(provider: RemotePlanProvider)`: Register a provider
- [x] `getProvider(type: RemoteProviderType): RemotePlanProvider | null`: Get provider by type
- [x] `hasProvider(type: RemoteProviderType): boolean`: Check availability
- [x] `getAvailableProviders(): RemoteProviderType[]`: List registered provider types
- [x] Tests verify registration, lookup, and missing provider handling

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
