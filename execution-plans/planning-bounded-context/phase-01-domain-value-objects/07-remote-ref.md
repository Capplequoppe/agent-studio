# Task 1.7: RemoteRef Value Object

## Title

Create RemoteRef value object for the Planning domain

## Description

Implement the `RemoteRef` value object that represents a reference to a remote entity (epic or issue) on an external platform (GitLab, GitHub). Contains provider type, project identifier, remote entity ID, and optional URL.

## Files

- `src/domain/planning/value-objects/remote-ref.ts`
- `src/domain/planning/value-objects/remote-ref.test.ts`

## Acceptance Criteria

- [ ] Extends `ValueObject<RemoteRefProps>`
- [ ] Properties: `provider` (gitlab|github), `projectId` (string), `remoteId` (string), `url` (optional string)
- [ ] Export `RemoteProviderType` union type
- [ ] Validates provider against allowed values
- [ ] Validates non-empty projectId and remoteId
- [ ] Trims projectId and remoteId
- [ ] `toString()` returns `provider:projectId#remoteId`
- [ ] Unit tests cover: valid gitlab/github creation, URL inclusion, invalid provider rejection, empty field rejection, trimming, equality, toString

## DDD / Clean Architecture / SOLID

- **Value Object**: Immutable, encapsulates remote reference semantics
- **OCP**: New providers can be added to the allowed list
- **SRP**: Single responsibility - remote entity reference
