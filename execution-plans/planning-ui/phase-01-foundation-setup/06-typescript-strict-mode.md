# Task 1.6: TypeScript Strict Mode Configuration

## Status
Not Started

## Description

Configure TypeScript strict mode with comprehensive compiler options to catch bugs at compile time. This addresses **Critical Finding C-27** (strict mode not configured) by enabling the strictest TypeScript settings to prevent runtime errors and improve code quality.

TypeScript strict mode includes:
- **`strict: true`:** Enable all strict type-checking options
- **`noUncheckedIndexedAccess: true`:** Prevent unchecked access to array/object properties
- **`exactOptionalPropertyTypes: true`:** Disallow `undefined` for optional properties
- **`noImplicitReturns: true`:** Ensure all code paths return a value
- **`noFallthroughCasesInSwitch: true`:** Prevent fallthrough in switch statements

## Acceptance Criteria

- [ ] Update `frontend/tsconfig.json` with strict compiler options
- [ ] Enable `strict: true` flag
- [ ] Enable `noUncheckedIndexedAccess: true`
- [ ] Enable `exactOptionalPropertyTypes: true`
- [ ] Enable `noImplicitReturns: true`
- [ ] Enable `noFallthroughCasesInSwitch: true`
- [ ] Enable `forceConsistentCasingInFileNames: true`
- [ ] Fix all existing TypeScript errors introduced by strict mode
- [ ] Document strict mode benefits in `frontend/TYPESCRIPT.md`
- [ ] Run `pnpm typecheck` successfully with no errors
- [ ] CI pipeline validates strict mode compliance

## Implementation Steps

### 1. Update tsconfig.json with Strict Options

Update `frontend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting - Strict Mode */
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitOverride": true,
    "forceConsistentCasingInFileNames": true,

    /* Path Aliases */
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

### 2. Fix Common Strict Mode Errors

#### noUncheckedIndexedAccess Fixes

**Before (unsafe):**
```typescript
const plan = plans[0]; // Type: Plan (could be undefined!)
plan.title; // Runtime error if plans is empty
```

**After (safe):**
```typescript
const plan = plans[0]; // Type: Plan | undefined
if (plan) {
  plan.title; // Safe access
}

// Or use optional chaining
plans[0]?.title;
```

#### exactOptionalPropertyTypes Fixes

**Before (loose):**
```typescript
interface CreatePlanDto {
  title: string;
  description?: string;
}

const dto: CreatePlanDto = {
  title: 'Plan',
  description: undefined, // ❌ Error with exactOptionalPropertyTypes
};
```

**After (strict):**
```typescript
interface CreatePlanDto {
  title: string;
  description?: string;
}

// Option 1: Omit undefined properties
const dto: CreatePlanDto = {
  title: 'Plan',
};

// Option 2: Conditionally build object
const dto: CreatePlanDto = {
  title: 'Plan',
  ...(description && { description }),
};
```

#### noImplicitReturns Fixes

**Before (unsafe):**
```typescript
function getStatus(plan: Plan): string {
  if (plan.status === 'active') {
    return 'Active';
  }
  // ❌ Missing return (implicitly returns undefined)
}
```

**After (safe):**
```typescript
function getStatus(plan: Plan): string {
  if (plan.status === 'active') {
    return 'Active';
  }
  return 'Inactive'; // Explicit return
}
```

### 3. Create TypeScript Guidelines Document

Create `frontend/TYPESCRIPT.md`:

```markdown
# TypeScript Strict Mode Guidelines

The Planning UI uses TypeScript strict mode to catch bugs at compile time. This document explains strict mode benefits and common patterns.

## Strict Mode Benefits

### 1. noUncheckedIndexedAccess

**Prevents:** Accessing array/object properties without checking existence

**Example:**
```typescript
const plans: Plan[] = [];
const plan = plans[0]; // Type: Plan | undefined (not Plan)

// ❌ Unsafe (runtime error if empty)
console.log(plan.title);

// ✅ Safe (checks existence first)
if (plan) {
  console.log(plan.title);
}

// ✅ Safe (optional chaining)
console.log(plan?.title);
```

### 2. exactOptionalPropertyTypes

**Prevents:** Passing `undefined` to optional properties

**Example:**
```typescript
interface CreatePlanDto {
  title: string;
  description?: string;
}

// ❌ Error (can't set optional prop to undefined)
const dto: CreatePlanDto = {
  title: 'Plan',
  description: undefined,
};

// ✅ Correct (omit property)
const dto: CreatePlanDto = {
  title: 'Plan',
};

// ✅ Correct (conditionally include)
const description = '...';
const dto: CreatePlanDto = {
  title: 'Plan',
  ...(description && { description }),
};
```

### 3. noImplicitReturns

**Prevents:** Missing return statements in functions

**Example:**
```typescript
// ❌ Error (missing return in else branch)
function getStatus(plan: Plan): string {
  if (plan.status === 'active') {
    return 'Active';
  }
}

// ✅ Correct (all paths return)
function getStatus(plan: Plan): string {
  if (plan.status === 'active') {
    return 'Active';
  }
  return 'Inactive';
}
```

### 4. strict (Includes Multiple Checks)

- `strictNullChecks`: Variables can't be null/undefined unless explicitly typed
- `strictFunctionTypes`: Function parameters are checked contravariantly
- `strictBindCallApply`: bind/call/apply have correct types
- `strictPropertyInitialization`: Class properties must be initialized
- `noImplicitAny`: No implicit `any` types
- `noImplicitThis`: `this` must have explicit type

## Common Patterns

### Safe Array Access

```typescript
// ❌ Unsafe
const first = items[0];
first.id; // Runtime error if empty

// ✅ Safe (with guard)
const first = items[0];
if (first) {
  first.id;
}

// ✅ Safe (with optional chaining)
items[0]?.id;

// ✅ Safe (with default)
const first = items[0] ?? { id: 'default' };
```

### Safe Object Property Access

```typescript
const plan: Record<string, string> = {};

// ❌ Unsafe
const title = plan['title']; // Type: string | undefined
title.toUpperCase(); // Runtime error if property doesn't exist

// ✅ Safe
const title = plan['title'];
if (title) {
  title.toUpperCase();
}

// ✅ Safe (with default)
const title = plan['title'] ?? 'Untitled';
```

### Conditional Object Building

```typescript
interface UpdateDto {
  title?: string;
  description?: string;
}

// ❌ Error (can't assign undefined to optional)
const dto: UpdateDto = {
  title: title ?? undefined,
};

// ✅ Correct (conditionally build)
const dto: UpdateDto = {
  ...(title && { title }),
  ...(description && { description }),
};

// ✅ Correct (use separate variables)
const dto: UpdateDto = {};
if (title) dto.title = title;
if (description) dto.description = description;
```

## Migration Strategy

If enabling strict mode on existing code:

1. **Enable one option at a time:**
   - Start with `strict: true`
   - Then add `noUncheckedIndexedAccess`
   - Then add `exactOptionalPropertyTypes`

2. **Fix errors incrementally:**
   - Run `pnpm typecheck` to see errors
   - Fix errors in one file at a time
   - Commit after each successful fix

3. **Use type guards:**
   ```typescript
   function isString(value: unknown): value is string {
     return typeof value === 'string';
   }
   ```

## CI/CD Integration

TypeScript strict mode is enforced in CI:

```yaml
- name: Type Check
  working-directory: ./frontend
  run: pnpm typecheck
```

Pull requests with TypeScript errors will fail CI checks.
```

### 4. Update package.json Scripts

Add typecheck script to `frontend/package.json`:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "typecheck": "tsc --noEmit",
    "lint": "biome check .",
    "format": "biome format --write .",
    "test": "vitest"
  }
}
```

### 5. Update CI Pipeline

Update `.github/workflows/frontend-ci.yml`:

```yaml
- name: Type Check
  working-directory: ./frontend
  run: pnpm typecheck

- name: Build
  working-directory: ./frontend
  run: pnpm build
```

## Additional Notes

### Performance Impact

- **Compile Time:** Negligible (<5% slower)
- **Runtime:** No impact (TypeScript types are erased at runtime)
- **Developer Experience:** Slower initially (fixing errors), faster long-term (fewer bugs)

### When to Use `any` Type

Avoid `any` unless absolutely necessary:

**Valid Uses:**
- Third-party libraries without type definitions
- Dynamic JSON parsing (use Zod for validation instead)

**Invalid Uses:**
- "I don't know the type" (use `unknown` instead)
- "Types are too hard" (invest time to learn types)

### Unknown vs Any

```typescript
// ❌ any (unsafe)
const data: any = JSON.parse('...');
data.foo.bar.baz; // No type checking

// ✅ unknown (safe)
const data: unknown = JSON.parse('...');
if (typeof data === 'object' && data !== null && 'foo' in data) {
  // Type narrowed to { foo: unknown }
}

// ✅✅ Zod (safest)
const dataSchema = z.object({ foo: z.string() });
const data = dataSchema.parse(JSON.parse('...'));
data.foo; // Type: string
```

## Test Cases

### noUncheckedIndexedAccess
1. Create array: `const items: string[] = []`
2. Access first element: `const first = items[0]`
3. Verify TypeScript infers type: `string | undefined`

### exactOptionalPropertyTypes
1. Define interface with optional prop: `description?: string`
2. Attempt to assign `undefined`: `{ description: undefined }`
3. Verify TypeScript error

### noImplicitReturns
1. Create function with if statement
2. Return value in if branch only
3. Verify TypeScript error: "Not all code paths return a value"

### CI Type Check
1. Introduce TypeScript error (e.g., `const x: string = 123`)
2. Push to GitHub
3. Verify CI fails with TypeScript error

## How It Contributes to the Overall Execution Plan

TypeScript strict mode provides **compile-time safety** that:
- **Catches Bugs Early:** Find errors before runtime (shift left)
- **Improves Code Quality:** Forces developers to handle edge cases
- **Reduces Runtime Errors:** Fewer null reference errors, undefined property access
- **Enables Refactoring:** Confident refactoring with type safety

**Unblocks:**
- All implementation phases (strict mode applies to all code)
- Code reviews (fewer bugs to catch in review)
- Production deployments (fewer runtime errors)

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

### Clean Code
- **Fail Fast:** Catch errors at compile time, not runtime
- **Explicit Over Implicit:** No implicit `any`, no unchecked array access
- **Self-Documenting:** Types serve as inline documentation

### SOLID Principles
- **Liskov Substitution Principle:** Strict function types ensure subtypes are substitutable
- **Interface Segregation Principle:** Exact optional properties prevent bloated interfaces

## References

- TypeScript Handbook: https://www.typescriptlang.org/docs/handbook/intro.html
- tsconfig Options: https://www.typescriptlang.org/tsconfig
- Strict Mode Guide: https://www.typescriptlang.org/tsconfig#strict
