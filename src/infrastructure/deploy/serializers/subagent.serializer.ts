import type { Hook } from '../../../domain/hook/hook.entity.js';
import type { SubAgent } from '../../../domain/subagent/subagent.aggregate.js';
import { serializeHooksToYaml } from './hook.serializer.js';

/**
 * Serializes a SubAgent to Claude Code agent markdown format.
 *
 * Output format:
 * ---
 * name: agent-name
 * description: Agent description
 * [optional fields]
 * ---
 *
 * [system prompt content]
 */
export function serializeSubAgentToMarkdown(subAgent: SubAgent): string {
  const frontmatter = buildSubAgentFrontmatter(subAgent);
  const content = subAgent.content.value;

  return `---\n${frontmatter}---\n\n${content}\n`;
}

function buildSubAgentFrontmatter(subAgent: SubAgent): string {
  const lines: string[] = [];

  // Required fields
  lines.push(`name: ${subAgent.name.value}`);
  lines.push(`description: ${escapeYamlString(subAgent.description.value)}`);

  // Optional fields
  if (subAgent.allowedTools) {
    const tools = subAgent.allowedTools.tools.join(', ');
    lines.push(`tools: ${tools}`);
  }

  if (subAgent.disallowedTools) {
    const tools = subAgent.disallowedTools.tools.join(', ');
    lines.push(`disallowedTools: ${tools}`);
  }

  if (subAgent.model) {
    lines.push(`model: ${subAgent.model.name}`);
  }

  if (subAgent.permissionMode) {
    lines.push(`permissionMode: ${subAgent.permissionMode.value}`);
  }

  // Skill references
  if (subAgent.skillRefs.length > 0) {
    const skillNames = subAgent.skillRefs.map((ref) => ref.value);
    lines.push(`skills:`);
    for (const skillName of skillNames) {
      lines.push(`  - ${skillName}`);
    }
  }

  // Hooks
  if (subAgent.hooks.length > 0) {
    lines.push(serializeHooksToYaml(subAgent.hooks as Hook[]));
  }

  return `${lines.join('\n')}\n`;
}

function escapeYamlString(value: string): string {
  // If the string contains special characters or newlines, quote it
  if (
    value.includes(':') ||
    value.includes('#') ||
    value.includes('\n') ||
    value.startsWith(' ') ||
    value.endsWith(' ')
  ) {
    // Use double quotes and escape internal quotes
    return `"${value.replace(/"/g, '\\"').replace(/\n/g, '\\n')}"`;
  }
  return value;
}

/**
 * Get the file path for a subagent within the .claude/agents directory.
 */
export function getSubAgentFilePath(subAgent: SubAgent): string {
  return `${subAgent.name.value}.md`;
}
