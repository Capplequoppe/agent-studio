import type { Hook } from '../../../domain/hook/hook.entity.js';
import type { Skill } from '../../../domain/skill/skill.aggregate.js';
import { serializeHooksToYaml } from './hook.serializer.js';

/**
 * Serializes a Skill to Claude Code SKILL.md format.
 *
 * Output format:
 * ---
 * name: skill-name
 * description: Skill description
 * [optional fields]
 * ---
 *
 * [skill content]
 */
export function serializeSkillToMarkdown(skill: Skill): string {
  const frontmatter = buildSkillFrontmatter(skill);
  const content = skill.content.value;

  return `---\n${frontmatter}---\n\n${content}\n`;
}

function buildSkillFrontmatter(skill: Skill): string {
  const lines: string[] = [];

  // Required fields
  lines.push(`name: ${skill.name.value}`);
  lines.push(`description: ${escapeYamlString(skill.description.value)}`);

  // Optional fields
  if (skill.disableModelInvocation) {
    lines.push('disable-model-invocation: true');
  }

  if (skill.userInvocable === false) {
    lines.push('user-invocable: false');
  }

  if (skill.allowedTools) {
    const tools = skill.allowedTools.tools.join(', ');
    lines.push(`allowed-tools: ${tools}`);
  }

  if (skill.model) {
    lines.push(`model: ${skill.model.name}`);
  }

  if (skill.context) {
    lines.push(`context: ${skill.context.value}`);
  }

  if (skill.agentRef) {
    lines.push(`agent: ${skill.agentRef.value}`);
  }

  // Hooks
  if (skill.hooks.length > 0) {
    lines.push(serializeHooksToYaml(skill.hooks as Hook[]));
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
 * Get the file path for a skill within the .claude/skills directory.
 */
export function getSkillFilePath(skill: Skill): string {
  return `${skill.name.value}/SKILL.md`;
}
