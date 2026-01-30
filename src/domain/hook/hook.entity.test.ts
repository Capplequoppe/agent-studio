import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import { Hook, type HookProps } from './hook.entity.js';
import { HookId } from './value-objects/hook-id.js';
import { HookLocation } from './value-objects/hook-location.js';
import { HookType } from './value-objects/hook-type.js';

function createHookProps(
  overrides: Partial<HookProps> & Pick<HookProps, 'location' | 'type'>,
): HookProps {
  return {
    id: HookId.generate(),
    command: undefined,
    prompt: undefined,
    ...overrides,
  };
}

describe('Hook', () => {
  describe('create', () => {
    it('should create valid prompt hook', () => {
      const locationResult = HookLocation.create('PreToolUse');
      const promptResult = PromptContent.create('Analyze the tool usage');

      expect(isOk(locationResult) && isOk(promptResult)).toBe(true);
      if (!isOk(locationResult) || !isOk(promptResult)) return;

      const result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
          prompt: promptResult.value,
        }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.location.value).toBe('PreToolUse');
        expect(result.value.type.isPrompt()).toBe(true);
        expect(result.value.prompt?.value).toBe('Analyze the tool usage');
      }
    });

    it('should create valid command hook', () => {
      const locationResult = HookLocation.create('PostToolUse');

      expect(isOk(locationResult)).toBe(true);
      if (!isOk(locationResult)) return;

      const result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.command(),
          command: 'echo "done"',
        }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.type.isCommand()).toBe(true);
        expect(result.value.command).toBe('echo "done"');
      }
    });

    it('should reject prompt hook without prompt', () => {
      const locationResult = HookLocation.create('PreToolUse');

      expect(isOk(locationResult)).toBe(true);
      if (!isOk(locationResult)) return;

      const result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
        }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('prompt field');
      }
    });

    it('should reject command hook without command', () => {
      const locationResult = HookLocation.create('PostToolUse');

      expect(isOk(locationResult)).toBe(true);
      if (!isOk(locationResult)) return;

      const result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.command(),
        }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('command field');
      }
    });

    it('should reject command hook at SessionStart', () => {
      const locationResult = HookLocation.create('SessionStart');

      expect(isOk(locationResult)).toBe(true);
      if (!isOk(locationResult)) return;

      const result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.command(),
          command: 'echo "start"',
        }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('session lifecycle');
      }
    });

    it('should reject command hook at SessionEnd', () => {
      const locationResult = HookLocation.create('SessionEnd');

      expect(isOk(locationResult)).toBe(true);
      if (!isOk(locationResult)) return;

      const result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.command(),
          command: 'echo "end"',
        }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('session lifecycle');
      }
    });

    it('should allow prompt hook at SessionStart', () => {
      const locationResult = HookLocation.create('SessionStart');
      const promptResult = PromptContent.create('Initialize session');

      expect(isOk(locationResult) && isOk(promptResult)).toBe(true);
      if (!isOk(locationResult) || !isOk(promptResult)) return;

      const result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
          prompt: promptResult.value,
        }),
      );

      expect(isOk(result)).toBe(true);
    });
  });

  describe('equals', () => {
    it('should return true for hooks with same ID', () => {
      const id = HookId.generate();
      const locationResult = HookLocation.create('PreToolUse');
      const promptResult = PromptContent.create('Test prompt');

      expect(isOk(locationResult) && isOk(promptResult)).toBe(true);
      if (!isOk(locationResult) || !isOk(promptResult)) return;

      const props = createHookProps({
        id,
        location: locationResult.value,
        type: HookType.prompt(),
        prompt: promptResult.value,
      });

      const hook1Result = Hook.create(props);
      const hook2Result = Hook.create(props);

      expect(isOk(hook1Result) && isOk(hook2Result)).toBe(true);
      if (isOk(hook1Result) && isOk(hook2Result)) {
        expect(hook1Result.value.equals(hook2Result.value)).toBe(true);
      }
    });

    it('should return false for hooks with different IDs', () => {
      const locationResult = HookLocation.create('PreToolUse');
      const promptResult = PromptContent.create('Test prompt');

      expect(isOk(locationResult) && isOk(promptResult)).toBe(true);
      if (!isOk(locationResult) || !isOk(promptResult)) return;

      const hook1Result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
          prompt: promptResult.value,
        }),
      );

      const hook2Result = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
          prompt: promptResult.value,
        }),
      );

      expect(isOk(hook1Result) && isOk(hook2Result)).toBe(true);
      if (isOk(hook1Result) && isOk(hook2Result)) {
        expect(hook1Result.value.equals(hook2Result.value)).toBe(false);
      }
    });
  });
});
