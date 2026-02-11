/**
 * Slugify Utility
 *
 * Converts text to URL-friendly and filename-friendly slugs.
 * Used for generating safe filenames from plan/epic/work item titles.
 */

/**
 * Convert text to slug format
 *
 * Rules:
 * - Lowercase
 * - Replace spaces and underscores with hyphens
 * - Remove special characters (keep alphanumeric and hyphens)
 * - Remove leading/trailing hyphens
 *
 * Examples:
 * - "My Plan" → "my-plan"
 * - "Phase 1: Setup" → "phase-1-setup"
 * - "Test___Plan" → "test-plan"
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special chars (keep word chars, spaces, hyphens)
    .replace(/[\s_-]+/g, '-') // Replace spaces/underscores/multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
}
