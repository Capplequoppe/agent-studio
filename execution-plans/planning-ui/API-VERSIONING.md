# API Versioning Strategy

## Versioning Scheme

Planning UI uses **URL-based versioning** with semantic versioning principles.

### Version Format

- **Pattern:** `/api/v{major}/`
- **Examples:** `/api/v1/plans`, `/api/v2/plans`

### Version Lifecycle

1. **v1 (Current):** Stable, supported, no breaking changes
2. **v2 (Future):** New version with breaking changes, released when needed
3. **v1 Deprecation:** v1 supported for 6 months after v2 release

## When to Create New Version

Create new major version (v2, v3) when:

- **Breaking Changes:** Response schema changes that break existing clients
- **Endpoint Removal:** Removing endpoints that clients depend on
- **Behavior Changes:** Changing core functionality in incompatible way

**Examples:**
- ✅ v2 needed: Renaming `status` field to `state`
- ✅ v2 needed: Removing `description` field from response
- ❌ v2 NOT needed: Adding new optional field `metadata`
- ❌ v2 NOT needed: Adding new endpoint `/plans/:id/unblocked-items`

## Backward Compatibility Rules

Within a major version (e.g., v1):

- ✅ **Safe Changes:**
  - Add new endpoints
  - Add new optional fields to responses
  - Add new optional query parameters
  - Make required fields optional
  - Add new enum values (for non-exhaustive enums)

- ❌ **Breaking Changes (require new version):**
  - Remove endpoints
  - Remove fields from responses
  - Rename fields
  - Change field types
  - Make optional fields required
  - Remove enum values

## Version Negotiation

Clients send `X-API-Version` header to request specific version:

```http
GET /api/v1/plans
X-API-Version: 1
```

Backend responds with supported version:

```http
HTTP/1.1 200 OK
X-API-Version: 1
```

If client requests unsupported version:

```http
HTTP/1.1 400 Bad Request
X-API-Version: 2
Content-Type: application/json

{
  "code": "UNSUPPORTED_API_VERSION",
  "message": "API version 3 is not supported. Current version: 2",
  "details": {
    "requestedVersion": 3,
    "supportedVersions": [1, 2]
  }
}
```

## Deprecation Policy

1. **Announce Deprecation:** Add deprecation notice to API docs
2. **Deprecation Period:** Support old version for 6 months
3. **Sunset Date:** Set sunset date in response headers
4. **Migration Guide:** Provide migration guide for v1 → v2
5. **Removal:** Remove old version after sunset date

**Deprecation Header Example:**

```http
HTTP/1.1 200 OK
Sunset: Sat, 31 Dec 2026 23:59:59 GMT
Link: <https://docs.example.com/api/v2/migration>; rel="alternate"
```

## Error Response Format

All error responses follow standardized format:

```json
{
  "code": "PLAN_NOT_FOUND",
  "message": "Plan with ID '123' not found",
  "details": {
    "planId": "123"
  },
  "timestamp": "2026-02-09T12:00:00Z",
  "path": "/api/v1/plans/123"
}
```

**Standard Error Codes:**
- `VALIDATION_ERROR` - Request validation failed (400)
- `UNAUTHORIZED` - Authentication required (401)
- `FORBIDDEN` - Insufficient permissions (403)
- `NOT_FOUND` - Resource not found (404)
- `CONFLICT` - Concurrency conflict (409)
- `INTERNAL_ERROR` - Server error (500)

## Response Validation

Frontend validates all API responses using Zod schemas:

```typescript
const plan = await get('/plans/123', planSchema);
// TypeScript knows 'plan' matches Plan type
// Runtime validation ensures server actually sent valid data
```

**Benefits:**
- Fail fast on schema mismatch (detect breaking changes immediately)
- Type safety (TypeScript types derived from Zod schemas)
- Self-documenting (schemas serve as contract documentation)

## Migration Path

### From Unversioned to v1

**Backend Changes:**
1. Add `/api/v1/` prefix to all routes
2. Keep unversioned routes for backward compatibility (6 months)
3. Add `X-API-Version` header support
4. Implement standard error response format

**Frontend Changes:**
1. Update `baseURL` to include `/v1` suffix
2. Add `X-API-Version: 1` header to all requests
3. Implement response validation with Zod schemas
4. Handle standard error responses

### From v1 to v2 (Future)

When breaking changes are needed:

1. **Backend:** Implement `/api/v2/` routes alongside `/api/v1/`
2. **Frontend:** Create v2 schemas and client
3. **Migration:** Update components one by one to use v2 client
4. **Deprecation:** After 6 months, remove v1 routes

## Implementation Checklist

- [x] Zod schemas created for all response types
- [x] Validated client with runtime validation
- [x] API hooks using validated client (example: usePlans)
- [x] Error interceptor for standard error handling
- [x] X-API-Version header support
- [ ] Backend routes use `/api/v1/` prefix
- [ ] Backend returns standard error format
- [ ] OpenAPI spec (optional, for documentation)

## Future Considerations

### API Gateway Integration

When scaling to production, consider API gateway:
- Rate limiting per client
- Request/response logging
- API key management
- Version routing

### GraphQL Alternative

For complex data fetching requirements:
- Consider GraphQL for flexibility
- Maintain REST for simple CRUD operations
- Use GraphQL federation for multiple services

### Contract Testing

Add contract tests:
- Pact or Spring Cloud Contract
- Ensure frontend/backend schema alignment
- Run in CI/CD pipeline
