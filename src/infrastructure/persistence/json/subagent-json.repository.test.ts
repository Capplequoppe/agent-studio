import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Hook, type HookProps } from '../../../domain/hook/hook.entity.js';
import { HookId } from '../../../domain/hook/value-objects/hook-id.js';
import { HookLocation } from '../../../domain/hook/value-objects/hook-location.js';
import { HookType } from '../../../domain/hook/value-objects/hook-type.js';
import { isOk } from '../../../domain/shared/result.js';
import { Description } from '../../../domain/shared/value-objects/description.js';
import { Model } from '../../../domain/shared/value-objects/model.js';
import { Name } from '../../../domain/shared/value-objects/name.js';
import { PermissionMode } from '../../../domain/shared/value-objects/permission-mode.js';
import { PromptContent } from '../../../domain/shared/value-objects/prompt-content.js';
import { ToolList } from '../../../domain/shared/value-objects/tool-list.js';
import { SkillId } from '../../../domain/skill/value-objects/skill-id.js';
import {
  SubAgent,
  type SubAgentProps,
} from '../../../domain/subagent/subagent.aggregate.js';
import { SubAgentId } from '../../../domain/subagent/value-objects/subagent-id.js';
import { SubAgentJsonRepository } from './subagent-json.repository.js';

function createTestSubAgentProps(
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

describe('SubAgentJsonRepository', () => {
  let tempDir: string;
  let repository: SubAgentJsonRepository;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'subagent-repo-test-'));
    repository = new SubAgentJsonRepository(tempDir);
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('save and findById', () => {
    it('should save and retrieve a subagent', async () => {
      const props = createTestSubAgentProps();
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const subAgent = subAgentResult.value;
      await repository.save(subAgent);

      const retrieved = await repository.findById(subAgent.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(subAgent.id.value);
      expect(retrieved?.name.value).toBe(subAgent.name.value);
      expect(retrieved?.description.value).toBe(subAgent.description.value);
      expect(retrieved?.content.value).toBe(subAgent.content.value);
    });

    it('should save subagent with all optional fields', async () => {
      const allowedToolsResult = ToolList.create(['Read', 'Write']);
      const disallowedToolsResult = ToolList.create(['Bash']);
      const modelResult = Model.create('opus');
      const permissionMode = PermissionMode.acceptEdits();
      const skillId = SkillId.generate();

      expect(
        isOk(allowedToolsResult) &&
          isOk(disallowedToolsResult) &&
          isOk(modelResult),
      ).toBe(true);
      if (
        !isOk(allowedToolsResult) ||
        !isOk(disallowedToolsResult) ||
        !isOk(modelResult)
      )
        return;

      const props = createTestSubAgentProps({
        allowedTools: allowedToolsResult.value,
        disallowedTools: disallowedToolsResult.value,
        model: modelResult.value,
        permissionMode,
        skillRefs: [skillId],
      });

      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const subAgent = subAgentResult.value;
      await repository.save(subAgent);

      const retrieved = await repository.findById(subAgent.id);
      expect(retrieved).not.toBeNull();
      if (retrieved === null) return;
      expect(retrieved.allowedTools?.tools).toEqual(['Read', 'Write']);
      expect(retrieved.disallowedTools?.tools).toEqual(['Bash']);
      expect(retrieved.model?.name).toBe('opus');
      expect(retrieved.permissionMode?.value).toBe('acceptEdits');
      expect(retrieved.skillRefs).toHaveLength(1);
      const firstSkillRef = retrieved.skillRefs[0];
      expect(firstSkillRef).toBeDefined();
      expect(firstSkillRef?.value).toBe(skillId.value);
    });

    it('should save subagent with hooks', async () => {
      const locationResult = HookLocation.create('PreToolUse');
      const promptResult = PromptContent.create('Check tool usage');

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

      const props = createTestSubAgentProps({ hooks: [hookResult.value] });
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const subAgent = subAgentResult.value;
      await repository.save(subAgent);

      const retrieved = await repository.findById(subAgent.id);
      expect(retrieved).not.toBeNull();
      if (retrieved === null) return;
      expect(retrieved.hooks).toHaveLength(1);
      const firstHook = retrieved.hooks[0];
      expect(firstHook).toBeDefined();
      expect(firstHook?.location.value).toBe('PreToolUse');
      expect(firstHook?.type.isPrompt()).toBe(true);
      expect(firstHook?.prompt?.value).toBe('Check tool usage');
    });

    it('should return null for non-existent subagent', async () => {
      const nonExistentId = SubAgentId.generate();
      const retrieved = await repository.findById(nonExistentId);
      expect(retrieved).toBeNull();
    });
  });

  describe('findByName', () => {
    it('should find subagent by name', async () => {
      const props = createTestSubAgentProps();
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const subAgent = subAgentResult.value;
      await repository.save(subAgent);

      const retrieved = await repository.findByName('testAgent');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(subAgent.id.value);
    });

    it('should return null for non-existent name', async () => {
      const retrieved = await repository.findByName('nonExistent');
      expect(retrieved).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all subagents', async () => {
      const props1 = createTestSubAgentProps();
      const name2Result = Name.create('testAgent2');
      expect(isOk(name2Result)).toBe(true);
      if (!isOk(name2Result)) return;

      const props2 = createTestSubAgentProps({ name: name2Result.value });

      const subAgent1Result = SubAgent.create(props1);
      const subAgent2Result = SubAgent.create(props2);
      expect(isOk(subAgent1Result) && isOk(subAgent2Result)).toBe(true);
      if (!isOk(subAgent1Result) || !isOk(subAgent2Result)) return;

      await repository.save(subAgent1Result.value);
      await repository.save(subAgent2Result.value);

      const allSubAgents = await repository.findAll();
      expect(allSubAgents).toHaveLength(2);
    });

    it('should return empty array when no subagents exist', async () => {
      const allSubAgents = await repository.findAll();
      expect(allSubAgents).toHaveLength(0);
    });
  });

  describe('delete', () => {
    it('should delete a subagent', async () => {
      const props = createTestSubAgentProps();
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const subAgent = subAgentResult.value;
      await repository.save(subAgent);

      let retrieved = await repository.findById(subAgent.id);
      expect(retrieved).not.toBeNull();

      await repository.delete(subAgent.id);

      retrieved = await repository.findById(subAgent.id);
      expect(retrieved).toBeNull();
    });
  });
});
