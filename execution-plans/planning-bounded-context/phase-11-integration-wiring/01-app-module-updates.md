# Task 11.1: AppModule Updates

## Title

Update AppModule with Planning modules

## Description

Add the Planning domain module and infrastructure module to the application root module.

## Files Modified

- `src/app.module.ts`

## Acceptance Criteria

- [ ] Import `PlanningDomainModule` in domain modules section
- [ ] Import `PlanningModule` (infrastructure) in infrastructure modules section
- [ ] Ensure correct import order (domain before infrastructure)
- [ ] Application bootstraps without errors

## Example

```typescript
@Module({
  imports: [
    EventEmitterModule.forRoot(),

    // Domain modules
    // ... existing ...
    PlanningDomainModule,

    // Infrastructure modules
    // ... existing ...
    PlanningModule,

    // API module
    ApiModule,
  ],
})
export class AppModule {}
```

## DDD / Clean Architecture / SOLID

- **Clean Architecture**: Clear layer ordering in module imports
- **OCP**: Module extended without modifying existing imports
