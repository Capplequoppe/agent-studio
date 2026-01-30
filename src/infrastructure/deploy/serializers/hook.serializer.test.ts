import { describe, expect, it } from 'vitest';
import { Hook, type HookProps } from '../../../domain/hook/hook.entity.js';
import { HookId } from '../../../domain/hook/value-objects/hook-id.js';
import { HookLocation } from '../../../domain/hook/value-objects/hook-location.js';
import { HookType } from '../../../domain/hook/value-objects/hook-type.js';
import { isOk } from '../../../domain/shared/result.js';
import { PromptContent } from '../../../domain/shared/value-objects/prompt-content.js';
import {
  serializeHooksToJson,
  serializeHooksToYaml,
} from './hook.serializer.js';

function createTestHookProps(
  overrides: Partial<HookProps> & Pick<HookProps, 'location' | 'type'>,
): HookProps {
  return {
    id: HookId.generate(),
    command: undefined,
    prompt: undefined,
    ...overrides,
  };
}

describe('Hook Serializer', () => {
  describe('serializeHooksToJson', () => {
    it('should return empty object for empty hooks array', () => {
      const result = serializeHooksToJson([]);

      expect(result).toEqual({});
    });

    it('should serialize a command hook', () => {
      const locationResult = HookLocation.create('PreToolUse');
      expect(isOk(locationResult)).toBe(true);
      if (!isOk(locationResult)) return;

      const hookResult = Hook.create(
        createTestHookProps({
          location: locationResult.value,
          type: HookType.command(),
          command: 'echo "test"',
        }),
      );
      expect(isOk(hookResult)).toBe(true);
      if (!isOk(hookResult)) return;

      const result = serializeHooksToJson([hookResult.value]);

      expect(result.hooks).toBeDefined();
      expect(result.hooks?.PreToolUse).toBeDefined();
      expect(result.hooks?.PreToolUse).toHaveLength(1);
      const preToolUseMatcher = result.hooks?.PreToolUse?.[0];
      expect(preToolUseMatcher).toBeDefined();
      const firstHook = preToolUseMatcher?.hooks[0];
      expect(firstHook?.type).toBe('command');
      expect(firstHook?.command).toBe('echo "test"');
    });

    it('should serialize a prompt hook', () => {
      const locationResult = HookLocation.create('Stop');
      const promptResult = PromptContent.create('Check if task is complete');
      expect(isOk(locationResult) && isOk(promptResult)).toBe(true);
      if (!isOk(locationResult) || !isOk(promptResult)) return;

      const hookResult = Hook.create(
        createTestHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
          prompt: promptResult.value,
        }),
      );
      expect(isOk(hookResult)).toBe(true);
      if (!isOk(hookResult)) return;

      const result = serializeHooksToJson([hookResult.value]);

      expect(result.hooks?.Stop).toBeDefined();
      const stopMatcher = result.hooks?.Stop?.[0];
      expect(stopMatcher).toBeDefined();
      const stopHook = stopMatcher?.hooks[0];
      expect(stopHook?.type).toBe('prompt');
      expect(stopHook?.prompt).toBe('Check if task is complete');
    });

    it('should group hooks by event type', () => {
      const preToolUseLocation = HookLocation.create('PreToolUse');
      const postToolUseLocation = HookLocation.create('PostToolUse');
      expect(isOk(preToolUseLocation) && isOk(postToolUseLocation)).toBe(true);
      if (!isOk(preToolUseLocation) || !isOk(postToolUseLocation)) return;

      const hook1Result = Hook.create(
        createTestHookProps({
          location: preToolUseLocation.value,
          type: HookType.command(),
          command: 'echo "pre"',
        }),
      );
      const hook2Result = Hook.create(
        createTestHookProps({
          location: postToolUseLocation.value,
          type: HookType.command(),
          command: 'echo "post"',
        }),
      );
      expect(isOk(hook1Result) && isOk(hook2Result)).toBe(true);
      if (!isOk(hook1Result) || !isOk(hook2Result)) return;

      const result = serializeHooksToJson([
        hook1Result.value,
        hook2Result.value,
      ]);

      expect(result.hooks?.PreToolUse).toHaveLength(1);
      expect(result.hooks?.PostToolUse).toHaveLength(1);
    });
  });

  describe('serializeHooksToYaml', () => {
    it('should return empty string for empty hooks array', () => {
      const result = serializeHooksToYaml([]);

      expect(result).toBe('');
    });

    it('should serialize a command hook to YAML', () => {
      const locationResult = HookLocation.create('PreToolUse');
      expect(isOk(locationResult)).toBe(true);
      if (!isOk(locationResult)) return;

      const hookResult = Hook.create(
        createTestHookProps({
          location: locationResult.value,
          type: HookType.command(),
          command: './scripts/validate.sh',
        }),
      );
      expect(isOk(hookResult)).toBe(true);
      if (!isOk(hookResult)) return;

      const result = serializeHooksToYaml([hookResult.value]);

      expect(result).toContain('hooks:');
      expect(result).toContain('PreToolUse:');
      expect(result).toContain('type: command');
      expect(result).toContain('command: "./scripts/validate.sh"');
    });

    it('should serialize a prompt hook to YAML', () => {
      const locationResult = HookLocation.create('Stop');
      const promptResult = PromptContent.create('Verify completion');
      expect(isOk(locationResult) && isOk(promptResult)).toBe(true);
      if (!isOk(locationResult) || !isOk(promptResult)) return;

      const hookResult = Hook.create(
        createTestHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
          prompt: promptResult.value,
        }),
      );
      expect(isOk(hookResult)).toBe(true);
      if (!isOk(hookResult)) return;

      const result = serializeHooksToYaml([hookResult.value]);

      expect(result).toContain('hooks:');
      expect(result).toContain('Stop:');
      expect(result).toContain('type: prompt');
      expect(result).toContain('prompt: "Verify completion"');
    });
  });
});
