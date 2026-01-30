import { describe, expect, it } from 'vitest';
import { Hook, type HookProps } from '../hook/hook.entity.js';
import { HookId } from '../hook/value-objects/hook-id.js';
import { HookLocation } from '../hook/value-objects/hook-location.js';
import { HookType } from '../hook/value-objects/hook-type.js';
import { isErr, isOk } from '../shared/result.js';
import { Description } from '../shared/value-objects/description.js';
import { Model } from '../shared/value-objects/model.js';
import { Name } from '../shared/value-objects/name.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import { ToolList } from '../shared/value-objects/tool-list.js';
import { SubAgentId } from '../subagent/value-objects/subagent-id.js';
import { Skill, type SkillProps } from './skill.aggregate.js';
import { SkillId } from './value-objects/skill-id.js';

function createSkillProps(overrides?: Partial<SkillProps>): SkillProps {
  const nameResult = Name.create('testSkill');
  const descriptionResult = Description.create('A test skill');
  const contentResult = PromptContent.create('Test content');

  if (!isOk(nameResult) || !isOk(descriptionResult) || !isOk(contentResult)) {
    throw new Error('Failed to create valid props');
  }

  return {
    id: SkillId.generate(),
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    context: undefined,
    disableModelInvocation: undefined,
    allowedTools: undefined,
    model: undefined,
    agentRef: undefined,
    hooks: undefined,
    userInvocable: undefined,
    ...overrides,
  };
}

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

describe('Skill', () => {
  describe('create', () => {
    it('should create valid skill with minimal props', () => {
      const props = createSkillProps();
      const result = Skill.create(props);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.name.value).toBe('testSkill');
        expect(result.value.description.value).toBe('A test skill');
        expect(result.value.content.value).toBe('Test content');
        expect(result.value.disableModelInvocation).toBe(false);
        expect(result.value.userInvocable).toBe(false);
      }
    });

    it('should create skill with allowed tools', () => {
      const toolsResult = ToolList.create(['Read', 'Write']);

      expect(isOk(toolsResult)).toBe(true);
      if (!isOk(toolsResult)) return;

      const result = Skill.create(
        createSkillProps({ allowedTools: toolsResult.value }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.allowedTools?.tools).toEqual(['Read', 'Write']);
      }
    });

    it('should create skill with model', () => {
      const modelResult = Model.create('sonnet');

      expect(isOk(modelResult)).toBe(true);
      if (!isOk(modelResult)) return;

      const result = Skill.create(
        createSkillProps({ model: modelResult.value }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.model?.name).toBe('sonnet');
      }
    });

    it('should reject skill with both agentRef and model', () => {
      const modelResult = Model.create('sonnet');
      const agentRef = SubAgentId.generate();

      expect(isOk(modelResult)).toBe(true);
      if (!isOk(modelResult)) return;

      const result = Skill.create(
        createSkillProps({
          model: modelResult.value,
          agentRef,
        }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('agentRef and model');
      }
    });

    it('should reject skill with model when disableModelInvocation is true', () => {
      const modelResult = Model.create('sonnet');

      expect(isOk(modelResult)).toBe(true);
      if (!isOk(modelResult)) return;

      const result = Skill.create(
        createSkillProps({
          model: modelResult.value,
          disableModelInvocation: true,
        }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('disableModelInvocation');
      }
    });

    it('should create skill with hooks', () => {
      const locationResult = HookLocation.create('PreToolUse');
      const promptResult = PromptContent.create('Check tool usage');

      expect(isOk(locationResult) && isOk(promptResult)).toBe(true);
      if (!isOk(locationResult) || !isOk(promptResult)) return;

      const hookResult = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
          prompt: promptResult.value,
        }),
      );

      expect(isOk(hookResult)).toBe(true);
      if (!isOk(hookResult)) return;

      const result = Skill.create(
        createSkillProps({ hooks: [hookResult.value] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.hooks).toHaveLength(1);
        expect(result.value.hasHookAt('PreToolUse')).toBe(true);
      }
    });

    it('should reject skill with duplicate hook locations', () => {
      const locationResult = HookLocation.create('PreToolUse');
      const promptResult = PromptContent.create('Check tool usage');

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
      if (!isOk(hook1Result) || !isOk(hook2Result)) return;

      const result = Skill.create(
        createSkillProps({ hooks: [hook1Result.value, hook2Result.value] }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('Duplicate');
      }
    });
  });

  describe('hasHookAt', () => {
    it('should return true when hook exists at location', () => {
      const locationResult = HookLocation.create('PostToolUse');
      const promptResult = PromptContent.create('Log tool result');

      expect(isOk(locationResult) && isOk(promptResult)).toBe(true);
      if (!isOk(locationResult) || !isOk(promptResult)) return;

      const hookResult = Hook.create(
        createHookProps({
          location: locationResult.value,
          type: HookType.prompt(),
          prompt: promptResult.value,
        }),
      );

      expect(isOk(hookResult)).toBe(true);
      if (!isOk(hookResult)) return;

      const result = Skill.create(
        createSkillProps({ hooks: [hookResult.value] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.hasHookAt('PostToolUse')).toBe(true);
        expect(result.value.hasHookAt('PreToolUse')).toBe(false);
      }
    });
  });
});
