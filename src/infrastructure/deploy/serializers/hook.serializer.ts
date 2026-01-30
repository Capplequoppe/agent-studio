import type { Hook } from '../../../domain/hook/hook.entity.js';
import type { HookLocationType } from '../../../domain/hook/value-objects/hook-location.js';

/**
 * Claude Code hooks configuration structure for settings.json
 */
export interface ClaudeCodeHooksConfig {
  hooks?: {
    [event: string]: ClaudeCodeHookMatcher[];
  };
}

export interface ClaudeCodeHookMatcher {
  matcher?: string;
  hooks: ClaudeCodeHookDefinition[];
}

export interface ClaudeCodeHookDefinition {
  type: 'command' | 'prompt';
  command?: string;
  prompt?: string;
  timeout?: number;
}

/**
 * Map domain hook locations to Claude Code hook event names.
 */
const HOOK_LOCATION_TO_EVENT: Record<HookLocationType, string> = {
  SessionStart: 'SessionStart',
  UserPromptSubmit: 'UserPromptSubmit',
  PreToolUse: 'PreToolUse',
  PermissionRequest: 'PermissionRequest',
  PostToolUse: 'PostToolUse',
  PostToolUseFailure: 'PostToolUseFailure',
  SubagentStart: 'SubagentStart',
  SubagentStop: 'SubagentStop',
  Stop: 'Stop',
  PreCompact: 'PreCompact',
  SessionEnd: 'SessionEnd',
  Notification: 'Notification',
};

/**
 * Serialize hooks to Claude Code settings.json format.
 */
export function serializeHooksToJson(hooks: Hook[]): ClaudeCodeHooksConfig {
  if (hooks.length === 0) {
    return {};
  }

  const config: ClaudeCodeHooksConfig = { hooks: {} };

  // Group hooks by location (event type)
  const hooksByLocation = new Map<string, Hook[]>();
  for (const hook of hooks) {
    const eventName = HOOK_LOCATION_TO_EVENT[hook.location.value];
    if (!hooksByLocation.has(eventName)) {
      hooksByLocation.set(eventName, []);
    }
    hooksByLocation.get(eventName)?.push(hook);
  }

  // Build the hooks configuration
  for (const [eventName, eventHooks] of hooksByLocation) {
    const matchers: ClaudeCodeHookMatcher[] = [];

    for (const hook of eventHooks) {
      const hookDef: ClaudeCodeHookDefinition = {
        type: hook.type.isCommand() ? 'command' : 'prompt',
      };

      if (hook.type.isCommand() && hook.command) {
        hookDef.command = hook.command;
      } else if (hook.type.isPrompt() && hook.prompt) {
        hookDef.prompt = hook.prompt.value;
      }

      matchers.push({
        hooks: [hookDef],
      });
    }

    if (config.hooks) {
      config.hooks[eventName] = matchers;
    }
  }

  return config;
}

/**
 * Serialize hooks to YAML format for inclusion in skill/subagent frontmatter.
 */
export function serializeHooksToYaml(hooks: Hook[]): string {
  if (hooks.length === 0) {
    return '';
  }

  const lines: string[] = ['hooks:'];

  // Group hooks by location
  const hooksByLocation = new Map<string, Hook[]>();
  for (const hook of hooks) {
    const eventName = HOOK_LOCATION_TO_EVENT[hook.location.value];
    if (!hooksByLocation.has(eventName)) {
      hooksByLocation.set(eventName, []);
    }
    hooksByLocation.get(eventName)?.push(hook);
  }

  for (const [eventName, eventHooks] of hooksByLocation) {
    lines.push(`  ${eventName}:`);

    for (const hook of eventHooks) {
      lines.push('    - hooks:');
      lines.push(
        `        - type: ${hook.type.isCommand() ? 'command' : 'prompt'}`,
      );

      if (hook.type.isCommand() && hook.command) {
        lines.push(`          command: "${escapeYamlString(hook.command)}"`);
      } else if (hook.type.isPrompt() && hook.prompt) {
        lines.push(
          `          prompt: "${escapeYamlString(hook.prompt.value)}"`,
        );
      }
    }
  }

  return lines.join('\n');
}

function escapeYamlString(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n');
}
