import { describe, expect, it } from 'vitest';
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
import {
  getSubAgentFilePath,
  serializeSubAgentToMarkdown,
} from './subagent.serializer.js';

function createTestSubAgentProps(
  overrides?: Partial<SubAgentProps>,
): SubAgentProps {
  const nameResult = Name.create('testAgent');
  const descriptionResult = Description.create('A test agent');
  const contentResult = PromptContent.create('You are a helpful agent.');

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

describe('SubAgent Serializer', () => {
  describe('serializeSubAgentToMarkdown', () => {
    it('should serialize a minimal subagent', () => {
      const props = createTestSubAgentProps();
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const markdown = serializeSubAgentToMarkdown(subAgentResult.value);

      expect(markdown).toContain('---');
      expect(markdown).toContain('name: testAgent');
      expect(markdown).toContain('description: A test agent');
      expect(markdown).toContain('You are a helpful agent.');
    });

    it('should serialize subagent with allowed tools', () => {
      const toolsResult = ToolList.create(['Read', 'Grep', 'Glob']);
      expect(isOk(toolsResult)).toBe(true);
      if (!isOk(toolsResult)) return;

      const props = createTestSubAgentProps({
        allowedTools: toolsResult.value,
      });
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const markdown = serializeSubAgentToMarkdown(subAgentResult.value);

      expect(markdown).toContain('tools: Read, Grep, Glob');
    });

    it('should serialize subagent with disallowed tools', () => {
      const toolsResult = ToolList.create(['Bash', 'Write']);
      expect(isOk(toolsResult)).toBe(true);
      if (!isOk(toolsResult)) return;

      const props = createTestSubAgentProps({
        disallowedTools: toolsResult.value,
      });
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const markdown = serializeSubAgentToMarkdown(subAgentResult.value);

      expect(markdown).toContain('disallowedTools: Bash, Write');
    });

    it('should serialize subagent with model', () => {
      const modelResult = Model.create('haiku');
      expect(isOk(modelResult)).toBe(true);
      if (!isOk(modelResult)) return;

      const props = createTestSubAgentProps({ model: modelResult.value });
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const markdown = serializeSubAgentToMarkdown(subAgentResult.value);

      expect(markdown).toContain('model: haiku');
    });

    it('should serialize subagent with permission mode', () => {
      const modelResult = Model.create('opus');
      expect(isOk(modelResult)).toBe(true);
      if (!isOk(modelResult)) return;

      const props = createTestSubAgentProps({
        permissionMode: PermissionMode.bypassPermissions(),
        model: modelResult.value,
      });
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const markdown = serializeSubAgentToMarkdown(subAgentResult.value);

      expect(markdown).toContain('permissionMode: bypassPermissions');
    });

    it('should serialize subagent with skill references', () => {
      const skillId1 = SkillId.generate();
      const skillId2 = SkillId.generate();

      const props = createTestSubAgentProps({
        skillRefs: [skillId1, skillId2],
      });
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const markdown = serializeSubAgentToMarkdown(subAgentResult.value);

      expect(markdown).toContain('skills:');
      expect(markdown).toContain(`  - ${skillId1.value}`);
      expect(markdown).toContain(`  - ${skillId2.value}`);
    });
  });

  describe('getSubAgentFilePath', () => {
    it('should return correct file path', () => {
      const props = createTestSubAgentProps();
      const subAgentResult = SubAgent.create(props);
      expect(isOk(subAgentResult)).toBe(true);
      if (!isOk(subAgentResult)) return;

      const filePath = getSubAgentFilePath(subAgentResult.value);

      expect(filePath).toBe('testAgent.md');
    });
  });
});
