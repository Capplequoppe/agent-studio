import { describe, expect, it } from 'vitest';
import { Hook, type HookProps } from '../hook/hook.entity.js';
import { HookId } from '../hook/value-objects/hook-id.js';
import { HookLocation } from '../hook/value-objects/hook-location.js';
import { HookType } from '../hook/value-objects/hook-type.js';
import { isErr, isOk } from '../shared/result.js';
import { Description } from '../shared/value-objects/description.js';
import { Model } from '../shared/value-objects/model.js';
import { Name } from '../shared/value-objects/name.js';
import { PermissionMode } from '../shared/value-objects/permission-mode.js';
import { PromptContent } from '../shared/value-objects/prompt-content.js';
import { ToolList } from '../shared/value-objects/tool-list.js';
import { SkillId } from '../skill/value-objects/skill-id.js';
import { SubAgent, type SubAgentProps } from './subagent.aggregate.js';
import { SubAgentId } from './value-objects/subagent-id.js';

function createSubAgentProps(
  overrides?: Partial<SubAgentProps>,
): SubAgentProps {
  const nameResult = Name.create('testAgent');
  const descriptionResult = Description.create('A test agent');
  const contentResult = PromptContent.create('Agent content');

  if (!isOk(nameResult) || !isOk(descriptionResult) || !isOk(contentResult)) {
    throw new Error('Failed to create valid props');
  }

  return {
    id: SubAgentId.generate(),
    name: nameResult.value,
    description: descriptionResult.value,
    content: contentResult.value,
    allowedTools: undefined,
    disallowedTools: undefined,
    model: undefined,
    permissionMode: undefined,
    skillRefs: undefined,
    hooks: undefined,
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

describe('SubAgent', () => {
  describe('create', () => {
    it('should create valid subagent with minimal props', () => {
      const props = createSubAgentProps();
      const result = SubAgent.create(props);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.name.value).toBe('testAgent');
        expect(result.value.description.value).toBe('A test agent');
        expect(result.value.content.value).toBe('Agent content');
      }
    });

    it('should create subagent with allowed tools', () => {
      const toolsResult = ToolList.create(['Read', 'Write']);

      expect(isOk(toolsResult)).toBe(true);
      if (!isOk(toolsResult)) return;

      const result = SubAgent.create(
        createSubAgentProps({ allowedTools: toolsResult.value }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.allowedTools?.tools).toEqual(['Read', 'Write']);
      }
    });

    it('should create subagent with disallowed tools', () => {
      const toolsResult = ToolList.create(['Bash']);

      expect(isOk(toolsResult)).toBe(true);
      if (!isOk(toolsResult)) return;

      const result = SubAgent.create(
        createSubAgentProps({ disallowedTools: toolsResult.value }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.disallowedTools?.tools).toEqual(['Bash']);
      }
    });

    it('should reject subagent with tool in both allowed and disallowed', () => {
      const allowedResult = ToolList.create(['Read', 'Write']);
      const disallowedResult = ToolList.create(['Write', 'Bash']);

      expect(isOk(allowedResult) && isOk(disallowedResult)).toBe(true);
      if (!isOk(allowedResult) || !isOk(disallowedResult)) return;

      const result = SubAgent.create(
        createSubAgentProps({
          allowedTools: allowedResult.value,
          disallowedTools: disallowedResult.value,
        }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('Write');
      }
    });

    it('should reject bypassPermissions without model', () => {
      const result = SubAgent.create(
        createSubAgentProps({
          permissionMode: PermissionMode.bypassPermissions(),
        }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('bypassPermissions');
      }
    });

    it('should allow bypassPermissions with model', () => {
      const modelResult = Model.create('opus');

      expect(isOk(modelResult)).toBe(true);
      if (!isOk(modelResult)) return;

      const result = SubAgent.create(
        createSubAgentProps({
          permissionMode: PermissionMode.bypassPermissions(),
          model: modelResult.value,
        }),
      );

      expect(isOk(result)).toBe(true);
    });

    it('should create subagent with skill references', () => {
      const skillId = SkillId.generate();

      const result = SubAgent.create(
        createSubAgentProps({ skillRefs: [skillId] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.skillRefs).toHaveLength(1);
        expect(result.value.hasSkillRef(skillId)).toBe(true);
      }
    });

    it('should create subagent with hooks', () => {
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

      const result = SubAgent.create(
        createSubAgentProps({ hooks: [hookResult.value] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.hooks).toHaveLength(1);
        expect(result.value.hasHookAt('PreToolUse')).toBe(true);
      }
    });

    it('should reject subagent with duplicate hook locations', () => {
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

      const result = SubAgent.create(
        createSubAgentProps({ hooks: [hook1Result.value, hook2Result.value] }),
      );

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error.message).toContain('Duplicate');
      }
    });
  });

  describe('hasSkillRef', () => {
    it('should return true when skill ref exists', () => {
      const skillId = SkillId.generate();

      const result = SubAgent.create(
        createSubAgentProps({ skillRefs: [skillId] }),
      );

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.hasSkillRef(skillId)).toBe(true);
        expect(result.value.hasSkillRef(SkillId.generate())).toBe(false);
      }
    });
  });
});
