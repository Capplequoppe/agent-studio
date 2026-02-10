/**
 * Validate UUID format (RFC 4122)
 */
export function isValidUUID(id: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(id);
}

/**
 * Validate route parameter is a valid UUID
 * Throws error with helpful message if invalid (caught by error boundary)
 */
export function validateUUIDParam(
  id: string | undefined,
  paramName: string,
): string {
  if (!id) {
    throw new Error(`${paramName} is required`);
  }

  if (!isValidUUID(id)) {
    throw new Error(
      `Invalid ${paramName}: ${id}. Expected UUID format (e.g., 123e4567-e89b-12d3-a456-426614174000)`,
    );
  }

  return id;
}
