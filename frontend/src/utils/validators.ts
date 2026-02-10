/**
 * Validate required field
 */
export function validateRequired(
  value: string | undefined,
): string | undefined {
  if (!value || value.trim() === '') {
    return 'This field is required';
  }
  return undefined;
}

/**
 * Validate UUID format
 */
export function validateUUID(value: string): string | undefined {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (!uuidRegex.test(value)) {
    return 'Invalid ID format';
  }

  return undefined;
}

/**
 * Validate minimum length
 */
export function validateMinLength(
  value: string,
  minLength: number,
): string | undefined {
  if (value.length < minLength) {
    return `Must be at least ${minLength} characters`;
  }
  return undefined;
}

/**
 * Validate maximum length
 */
export function validateMaxLength(
  value: string,
  maxLength: number,
): string | undefined {
  if (value.length > maxLength) {
    return `Must be at most ${maxLength} characters`;
  }
  return undefined;
}
