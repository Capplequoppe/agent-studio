/**
 * Sync Configuration Validation Utilities
 *
 * Validates remote provider configuration for GitLab and GitHub
 */

export type Provider = 'gitlab' | 'github';

/**
 * Parsed remote reference
 */
export interface ParsedRemoteRef {
  provider: Provider;
  projectId: string;
}

/**
 * Validate project ID based on provider type
 *
 * @param provider - The remote provider (gitlab | github)
 * @param projectId - The project/repository identifier
 * @returns Error message if invalid, null if valid
 */
export function validateProjectId(
  provider: Provider,
  projectId: string,
): string | null {
  if (!projectId.trim()) {
    return 'Project ID is required';
  }

  if (provider === 'gitlab') {
    if (!/^\d+$/.test(projectId)) {
      return 'GitLab project ID must be numeric';
    }
  }

  if (provider === 'github') {
    if (!/^[^/]+\/[^/]+$/.test(projectId)) {
      return 'GitHub repository must be in format: owner/repo';
    }
  }

  return null;
}

/**
 * Parse remote reference string into provider and project ID
 *
 * @param remoteRef - The remote reference string (format: "provider:projectId")
 * @returns Parsed reference or null if invalid
 */
export function parseRemoteRef(
  remoteRef?: string | null,
): ParsedRemoteRef | null {
  if (!remoteRef) return null;

  const [provider, projectId] = remoteRef.split(':');
  if (provider !== 'gitlab' && provider !== 'github') return null;
  if (!projectId) return null;

  return { provider, projectId };
}

/**
 * Format provider and project ID into remote reference string
 *
 * @param provider - The remote provider
 * @param projectId - The project/repository identifier
 * @returns Formatted remote reference string
 */
export function formatRemoteRef(provider: Provider, projectId: string): string {
  return `${provider}:${projectId}`;
}
