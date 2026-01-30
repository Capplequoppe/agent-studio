import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { isOk } from '../../../domain/shared/result.js';
import { Description } from '../../../domain/shared/value-objects/description.js';
import { Model } from '../../../domain/shared/value-objects/model.js';
import { Name } from '../../../domain/shared/value-objects/name.js';
import { PromptContent } from '../../../domain/shared/value-objects/prompt-content.js';
import { ToolList } from '../../../domain/shared/value-objects/tool-list.js';
import {
  Skill,
  type SkillProps,
} from '../../../domain/skill/skill.aggregate.js';
import { SkillId } from '../../../domain/skill/value-objects/skill-id.js';
import { SkillJsonRepository } from './skill-json.repository.js';

function createTestSkillProps(overrides?: Partial<SkillProps>): SkillProps {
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

describe('SkillJsonRepository', () => {
  let tempDir: string;
  let repository: SkillJsonRepository;

  beforeEach(async () => {
    tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'skill-repo-test-'));
    repository = new SkillJsonRepository(tempDir);
  });

  afterEach(async () => {
    await fs.rm(tempDir, { recursive: true, force: true });
  });

  describe('save and findById', () => {
    it('should save and retrieve a skill', async () => {
      const props = createTestSkillProps();
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const skill = skillResult.value;
      await repository.save(skill);

      const retrieved = await repository.findById(skill.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(skill.id.value);
      expect(retrieved?.name.value).toBe(skill.name.value);
      expect(retrieved?.description.value).toBe(skill.description.value);
      expect(retrieved?.content.value).toBe(skill.content.value);
    });

    it('should save skill with all optional fields', async () => {
      const contextResult = PromptContent.create('Test context');
      const toolsResult = ToolList.create(['Read', 'Write']);
      const modelResult = Model.create('sonnet', '1.0.0');

      expect(
        isOk(contextResult) && isOk(toolsResult) && isOk(modelResult),
      ).toBe(true);
      if (!isOk(contextResult) || !isOk(toolsResult) || !isOk(modelResult))
        return;

      const props = createTestSkillProps({
        context: contextResult.value,
        disableModelInvocation: false,
        allowedTools: toolsResult.value,
        model: modelResult.value,
        userInvocable: true,
      });

      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const skill = skillResult.value;
      await repository.save(skill);

      const retrieved = await repository.findById(skill.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.context?.value).toBe('Test context');
      expect(retrieved?.allowedTools?.tools).toEqual(['Read', 'Write']);
      expect(retrieved?.model?.name).toBe('sonnet');
      expect(retrieved?.model?.version).toBe('1.0.0');
      expect(retrieved?.userInvocable).toBe(true);
    });

    it('should return null for non-existent skill', async () => {
      const nonExistentId = SkillId.generate();
      const retrieved = await repository.findById(nonExistentId);
      expect(retrieved).toBeNull();
    });
  });

  describe('findByName', () => {
    it('should find skill by name', async () => {
      const props = createTestSkillProps();
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const skill = skillResult.value;
      await repository.save(skill);

      const retrieved = await repository.findByName('testSkill');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.id.value).toBe(skill.id.value);
    });

    it('should return null for non-existent name', async () => {
      const retrieved = await repository.findByName('nonExistent');
      expect(retrieved).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all skills', async () => {
      const props1 = createTestSkillProps();
      const name2Result = Name.create('testSkill2');
      expect(isOk(name2Result)).toBe(true);
      if (!isOk(name2Result)) return;

      const props2 = createTestSkillProps({ name: name2Result.value });

      const skill1Result = Skill.create(props1);
      const skill2Result = Skill.create(props2);
      expect(isOk(skill1Result) && isOk(skill2Result)).toBe(true);
      if (!isOk(skill1Result) || !isOk(skill2Result)) return;

      await repository.save(skill1Result.value);
      await repository.save(skill2Result.value);

      const allSkills = await repository.findAll();
      expect(allSkills).toHaveLength(2);
    });

    it('should return empty array when no skills exist', async () => {
      const allSkills = await repository.findAll();
      expect(allSkills).toHaveLength(0);
    });
  });

  describe('delete', () => {
    it('should delete a skill', async () => {
      const props = createTestSkillProps();
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const skill = skillResult.value;
      await repository.save(skill);

      let retrieved = await repository.findById(skill.id);
      expect(retrieved).not.toBeNull();

      await repository.delete(skill.id);

      retrieved = await repository.findById(skill.id);
      expect(retrieved).toBeNull();
    });
  });

  describe('update', () => {
    it('should update existing skill', async () => {
      const props = createTestSkillProps();
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const skill = skillResult.value;
      await repository.save(skill);

      const newDescResult = Description.create('Updated description');
      expect(isOk(newDescResult)).toBe(true);
      if (!isOk(newDescResult)) return;

      const updatedProps = createTestSkillProps({
        id: skill.id,
        description: newDescResult.value,
      });
      const updatedSkillResult = Skill.create(updatedProps);
      expect(isOk(updatedSkillResult)).toBe(true);
      if (!isOk(updatedSkillResult)) return;

      await repository.save(updatedSkillResult.value);

      const retrieved = await repository.findById(skill.id);
      expect(retrieved?.description.value).toBe('Updated description');
    });
  });
});
