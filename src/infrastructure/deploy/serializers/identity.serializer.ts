import type { Identity } from '../../../domain/identity/identity.aggregate.js';

/**
 * Serializes an Identity to CLAUDE.md format.
 *
 * The CLAUDE.md file contains the identity's content which serves as
 * persistent context for Claude Code sessions.
 */
export function serializeIdentityToClaudeMd(identity: Identity): string {
  const lines: string[] = [];

  // Add a header comment with identity metadata
  lines.push(`# ${identity.name.value}`);
  lines.push('');
  lines.push(`> ${identity.description.value}`);
  lines.push('');

  // Add the main content
  lines.push(identity.content.value);

  return `${lines.join('\n')}\n`;
}

/**
 * Get the folder name for an identity deployment.
 */
export function getIdentityFolderName(identity: Identity): string {
  return identity.name.value;
}
