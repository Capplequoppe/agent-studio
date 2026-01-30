import { describe, expect, it } from 'vitest';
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
import {
  getSkillFilePath,
  serializeSkillToMarkdown,
} from './skill.serializer.js';

function createTestSkillProps(overrides?: Partial<SkillProps>): SkillProps {
  const nameResult = Name.create('testSkill');
  const descriptionResult = Description.create('A test skill');
  const contentResult = PromptContent.create('Test skill content');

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

describe('Skill Serializer', () => {
  describe('serializeSkillToMarkdown', () => {
    it('should serialize a minimal skill', () => {
      const props = createTestSkillProps();
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const markdown = serializeSkillToMarkdown(skillResult.value);

      expect(markdown).toContain('---');
      expect(markdown).toContain('name: testSkill');
      expect(markdown).toContain('description: A test skill');
      expect(markdown).toContain('Test skill content');
    });

    it('should serialize skill with allowed tools', () => {
      const toolsResult = ToolList.create(['Read', 'Write', 'Bash']);
      expect(isOk(toolsResult)).toBe(true);
      if (!isOk(toolsResult)) return;

      const props = createTestSkillProps({ allowedTools: toolsResult.value });
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const markdown = serializeSkillToMarkdown(skillResult.value);

      expect(markdown).toContain('allowed-tools: Read, Write, Bash');
    });

    it('should serialize skill with model', () => {
      const modelResult = Model.create('sonnet');
      expect(isOk(modelResult)).toBe(true);
      if (!isOk(modelResult)) return;

      const props = createTestSkillProps({ model: modelResult.value });
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const markdown = serializeSkillToMarkdown(skillResult.value);

      expect(markdown).toContain('model: sonnet');
    });

    it('should serialize skill with disable-model-invocation', () => {
      const props = createTestSkillProps({ disableModelInvocation: true });
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const markdown = serializeSkillToMarkdown(skillResult.value);

      expect(markdown).toContain('disable-model-invocation: true');
    });

    it('should serialize skill with user-invocable false', () => {
      const props = createTestSkillProps({ userInvocable: false });
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const markdown = serializeSkillToMarkdown(skillResult.value);

      expect(markdown).toContain('user-invocable: false');
    });

    it('should escape special characters in description', () => {
      const descResult = Description.create('A skill: with special #chars');
      expect(isOk(descResult)).toBe(true);
      if (!isOk(descResult)) return;

      const props = createTestSkillProps({ description: descResult.value });
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const markdown = serializeSkillToMarkdown(skillResult.value);

      expect(markdown).toContain('description: "A skill: with special #chars"');
    });
  });

  describe('getSkillFilePath', () => {
    it('should return correct file path', () => {
      const props = createTestSkillProps();
      const skillResult = Skill.create(props);
      expect(isOk(skillResult)).toBe(true);
      if (!isOk(skillResult)) return;

      const filePath = getSkillFilePath(skillResult.value);

      expect(filePath).toBe('testSkill/SKILL.md');
    });
  });
});
