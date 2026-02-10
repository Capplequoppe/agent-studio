# TypeScript Strict Mode Guide

This project uses **TypeScript strict mode** with additional safety flags to catch bugs at compile time and improve code quality.

## Enabled Compiler Options

### Core Strict Flags (via `strict: true`)

```json
{
  "strict": true,  // Enables all strict type-checking options
  "noImplicitAny": true,  // Error on expressions with implied 'any' type
  "strictNullChecks": true,  // Null and undefined are not in every type's domain
  "strictFunctionTypes": true,  // Check function types strictly
  "strictBindCallApply": true,  // Check bind, call, apply methods strictly
  "strictPropertyInitialization": true,  // Check class property initialization
  "noImplicitThis": true,  // Error when 'this' has type 'any'
  "alwaysStrict": true  // Parse in strict mode and emit "use strict"
}
```

### Additional Safety Flags

```json
{
  "noUncheckedIndexedAccess": true,  // Array/object index access returns T | undefined
  "exactOptionalPropertyTypes": true,  // Optional props can't be set to undefined explicitly
  "noImplicitReturns": true,  // All code paths must return a value
  "noFallthroughCasesInSwitch": true,  // No fallthrough in switch statements
  "noUnusedLocals": true,  // Error on unused local variables
  "noUnusedParameters": true,  // Error on unused function parameters
  "forceConsistentCasingInFileNames": true  // Enforce consistent casing in imports
}
```

## Common Patterns and Solutions

### 1. Array/Object Index Access Returns `T | undefined`

**Flag**: `noUncheckedIndexedAccess: true`

**Problem**:
```typescript
const items = ['a', 'b', 'c'];
const first = items[0]; // Type: string | undefined (not string!)
```

**Solutions**:

**Option 1**: Non-null assertion (when you're certain)
```typescript
const first = items[0]!; // Type: string
```

**Option 2**: Optional chaining + nullish coalescing
```typescript
const first = items[0] ?? 'default'; // Type: string
```

**Option 3**: Explicit check
```typescript
const first = items[0];
if (first) {
  // first is string here
  console.log(first.toUpperCase());
}
```

**Best Practice**: Use option 2 or 3 for safety. Only use `!` when you're absolutely certain the index exists.

### 2. Exact Optional Property Types

**Flag**: `exactOptionalPropertyTypes: true`

**Problem**:
```typescript
interface User {
  name: string;
  age?: number;
}

// ❌ Error: Can't assign undefined explicitly
const user: User = { name: 'Alice', age: undefined };
```

**Solutions**:

**Option 1**: Omit the property
```typescript
// ✅ Correct
const user: User = { name: 'Alice' };
```

**Option 2**: Conditionally include the property
```typescript
// ✅ Correct
const user: User = {
  name: 'Alice',
  ...(hasAge ? { age: 25 } : {}),
};
```

**Option 3**: Use union type if undefined is valid
```typescript
interface User {
  name: string;
  age?: number | undefined; // Now undefined is explicitly allowed
}
```

**Best Practice**: Prefer option 1 or 2. Optional props should mean "may be absent", not "may be undefined".

### 3. Null and Undefined Checks

**Flag**: `strictNullChecks: true`

**Problem**:
```typescript
function greet(name: string | null) {
  return `Hello ${name.toUpperCase()}`; // ❌ Error: name might be null
}
```

**Solutions**:

**Option 1**: Type guard
```typescript
function greet(name: string | null) {
  if (!name) return 'Hello stranger';
  return `Hello ${name.toUpperCase()}`;
}
```

**Option 2**: Optional chaining
```typescript
function greet(name: string | null) {
  return `Hello ${name?.toUpperCase() ?? 'stranger'}`;
}
```

**Option 3**: Non-null assertion (when you're certain)
```typescript
function greet(name: string | null) {
  return `Hello ${name!.toUpperCase()}`;
}
```

**Best Practice**: Prefer option 1 or 2. Avoid `!` unless you're absolutely certain the value is not null.

### 4. Function Return Types

**Flag**: `noImplicitReturns: true`

**Problem**:
```typescript
// ❌ Error: Not all code paths return a value
function getStatus(code: number): string {
  if (code === 200) {
    return 'OK';
  }
  // Missing return for other cases!
}
```

**Solutions**:

**Option 1**: Ensure all paths return
```typescript
function getStatus(code: number): string {
  if (code === 200) {
    return 'OK';
  }
  return 'Error';
}
```

**Option 2**: Throw for invalid cases
```typescript
function getStatus(code: number): string {
  if (code === 200) {
    return 'OK';
  }
  throw new Error(`Unknown code: ${code}`);
}
```

**Best Practice**: Be explicit about all code paths. Use exhaustive checks with `never` type for enums.

### 5. Switch Statement Fallthrough

**Flag**: `noFallthroughCasesInSwitch: true`

**Problem**:
```typescript
// ❌ Error: Fallthrough case in switch
switch (status) {
  case 'pending':
    console.log('Pending');
  case 'approved': // Missing break!
    console.log('Approved');
}
```

**Solutions**:

**Option 1**: Add break statements
```typescript
switch (status) {
  case 'pending':
    console.log('Pending');
    break;
  case 'approved':
    console.log('Approved');
    break;
}
```

**Option 2**: Use return statements
```typescript
function getStatusColor(status: string): string {
  switch (status) {
    case 'pending':
      return 'yellow';
    case 'approved':
      return 'green';
    default:
      return 'gray';
  }
}
```

**Best Practice**: Prefer option 2 (return) over break when returning values.

### 6. Unused Variables and Parameters

**Flags**: `noUnusedLocals: true`, `noUnusedParameters: true`

**Problem**:
```typescript
// ❌ Error: 'status' is declared but never used
function updateUser(id: string, status: string) {
  return fetch(`/users/${id}`);
}
```

**Solutions**:

**Option 1**: Prefix with underscore
```typescript
function updateUser(id: string, _status: string) {
  return fetch(`/users/${id}`);
}
```

**Option 2**: Remove unused parameters
```typescript
function updateUser(id: string) {
  return fetch(`/users/${id}`);
}
```

**Option 3**: Use rest parameters
```typescript
function updateUser(id: string, ..._args: unknown[]) {
  return fetch(`/users/${id}`);
}
```

**Best Practice**: Remove unused code. Use underscore prefix only when the parameter position matters (e.g., React hooks dependencies).

### 7. Class Property Initialization

**Flag**: `strictPropertyInitialization: true`

**Problem**:
```typescript
class User {
  name: string; // ❌ Error: Property 'name' has no initializer
}
```

**Solutions**:

**Option 1**: Initialize in constructor
```typescript
class User {
  name: string;

  constructor(name: string) {
    this.name = name;
  }
}
```

**Option 2**: Inline initialization
```typescript
class User {
  name: string = '';
}
```

**Option 3**: Definite assignment assertion
```typescript
class User {
  name!: string; // Tells TS "trust me, this will be initialized"

  constructor() {
    this.initialize();
  }

  private initialize() {
    this.name = 'Unknown';
  }
}
```

**Best Practice**: Prefer option 1 or 2. Only use `!` when initialization happens through methods called from constructor.

## React-Specific Patterns

### Component Props with Optional Properties

```typescript
// ❌ Don't do this
interface ButtonProps {
  onClick?: () => void;
}

function Button({ onClick }: ButtonProps) {
  return <button onClick={onClick}>Click</button>; // onClick might be undefined!
}

// ✅ Do this
interface ButtonProps {
  onClick?: () => void;
}

function Button({ onClick }: ButtonProps) {
  return <button onClick={onClick ?? (() => {})}>Click</button>;
}

// ✅ Or this (better)
interface ButtonProps {
  onClick?: () => void;
}

function Button({ onClick }: ButtonProps) {
  const handleClick = () => {
    onClick?.();
  };

  return <button onClick={handleClick}>Click</button>;
}
```

### State with Nullable Values

```typescript
// Type is inferred as null, can never be changed!
const [user, setUser] = useState(null);

// ✅ Explicitly type the state
const [user, setUser] = useState<User | null>(null);

// Later...
if (user) {
  console.log(user.name); // Type: User (not User | null)
}
```

### Event Handlers

```typescript
// ❌ Implicit any
function handleChange(e) {
  console.log(e.target.value);
}

// ✅ Explicit event type
function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
  console.log(e.target.value);
}

// ✅ Or use type inference with inline handlers
<input onChange={(e) => console.log(e.target.value)} />
```

## API Response Handling

### Zod Schema Validation

We use Zod for runtime validation. TypeScript types are inferred from schemas:

```typescript
import { z } from 'zod';

// Define schema
const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  age: z.number().optional(),
});

// Infer TypeScript type
type User = z.infer<typeof userSchema>;

// Validate API response
const response = await fetch('/api/users/1');
const data = await response.json();
const user = userSchema.parse(data); // Type: User (validated at runtime!)
```

### Anti-Corruption Layer

Transform API DTOs to domain models to isolate frontend from backend changes:

```typescript
// API DTO (matches backend exactly)
interface UserResponseDto {
  id: string;
  full_name: string; // snake_case from backend
  created_at: string; // ISO 8601 string
}

// Domain Model (optimized for frontend)
interface User {
  id: string;
  fullName: string; // camelCase for frontend
  createdAt: Date; // Native Date object
}

// Transformation layer
function toUser(dto: UserResponseDto): User {
  return {
    id: dto.id,
    fullName: dto.full_name,
    createdAt: new Date(dto.created_at),
  };
}
```

## Common Pitfalls and Solutions

### 1. Type Assertions vs Type Guards

```typescript
// ❌ Type assertion (unsafe)
const value = data as string;

// ✅ Type guard (safe)
if (typeof data === 'string') {
  const value = data; // Type: string
}

// ✅ Zod validation (runtime safety)
const stringSchema = z.string();
const value = stringSchema.parse(data); // Throws if not string
```

### 2. `any` vs `unknown`

```typescript
// ❌ 'any' disables type checking
function processData(data: any) {
  return data.value.nested.property; // No error, but might crash!
}

// ✅ 'unknown' requires type checking
function processData(data: unknown) {
  if (typeof data === 'object' && data !== null && 'value' in data) {
    // Now we can access data.value safely
  }
}
```

### 3. Array.prototype.find() Returns `T | undefined`

```typescript
const users = [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }];

// ❌ Type: { id: number; name: string } | undefined
const user = users.find((u) => u.id === 1);
console.log(user.name); // Error: user might be undefined

// ✅ Option 1: Check before use
const user = users.find((u) => u.id === 1);
if (user) {
  console.log(user.name);
}

// ✅ Option 2: Provide default
const user = users.find((u) => u.id === 1) ?? { id: 0, name: 'Unknown' };
console.log(user.name);
```

## Migration Strategy

If you have existing code that doesn't comply with strict mode:

1. **Enable strict mode** in `tsconfig.json`
2. **Fix errors incrementally** (start with critical files)
3. **Use `// @ts-expect-error` temporarily** for planned fixes
4. **Document workarounds** with comments explaining why
5. **Refactor gradually** - don't feel pressured to fix everything at once

### Example Migration Comment

```typescript
// @ts-expect-error TODO: Add proper type guard for legacy API response
const legacyData = response.data as LegacyType;
```

## Tools and Resources

### VS Code Extensions
- **ESLint** - Catches additional issues beyond TypeScript
- **Prettier** - Consistent code formatting
- **Error Lens** - Inline error highlighting

### TypeScript Compiler
```bash
# Type check entire project
pnpm typecheck

# Type check with watch mode
pnpm tsc --watch --noEmit
```

### Useful Type Utilities

```typescript
// Make all properties required
type Required<T> = { [P in keyof T]-?: T[P] };

// Make all properties optional
type Partial<T> = { [P in keyof T]?: T[P] };

// Pick specific properties
type Pick<T, K extends keyof T> = { [P in K]: T[P] };

// Omit specific properties
type Omit<T, K extends keyof T> = Pick<T, Exclude<keyof T, K>>;

// Extract non-nullable type
type NonNullable<T> = T extends null | undefined ? never : T;
```

## References

- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)
- [TypeScript Strict Mode Guide](https://www.typescriptlang.org/tsconfig#strict)
- [React TypeScript Cheatsheet](https://react-typescript-cheatsheet.netlify.app/)
- [Zod Documentation](https://zod.dev/)
